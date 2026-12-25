import { getEffectiveWeeklyExpenses, isDemoEdition } from '../core/demo';
import { BALANCE } from '../config/balance';
import {
  applyXpToSkillState,
  xpRequiredForNextLevel as coreXpRequiredForNextLevel,
} from '../core/skills/skillProgression';
import { AI_PLANS } from '../data/aiPlans';
import { DISTRIBUTION_CHANNELS } from '../data/channels';
import { MVP_SCOPES } from '../data/ideas';
import { QUALITY_METRIC_ORDER } from '../data/skills';
import { getWorldStageSpec } from '../data/worldProgression';
import { getDict } from '../i18n';
import { Locale } from '../i18n/types';
import {
  AIAgentDef,
  AIPlanId,
  DevApproachDef,
  DevIncident,
  DiagnosticFeedback,
  MarketingCampaignDef,
  MvpScopeId,
  ProductIdea,
  ProjectStage,
  PublishedProduct,
  QualityMetricId,
  QualityReport,
  SkillId,
  SkillState,
  StudioTier,
  UpgradeId,
  WorldStageId,
} from '../types/game';

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function xpRequiredForNextLevel(level: number): number {
  return coreXpRequiredForNextLevel(level);
}

export function addSkillXp(
  skill: SkillState,
  amount: number,
  source: 'project' | 'course'
): { nextSkill: SkillState; levelsGained: number } {
  const scaledAmount = Math.max(
    0,
    Math.round(
      amount *
        (source === 'project'
          ? BALANCE.practicalXpMultiplier
          : BALANCE.courseXpMultiplier)
    )
  );
  const { nextSkill, levelsGained } = applyXpToSkillState(
    skill,
    scaledAmount,
    source
  );
  return { nextSkill, levelsGained };
}

function effectiveSkillLevel(level: number): number {
  const clamped = Math.max(1, level);
  return clamped <= 100 ? clamped : 100 + (clamped - 100) * 0.25;
}

export function computeRequirementsClarity(params: {
  skills: Record<SkillId, SkillState>;
  approach: DevApproachDef;
  idea: ProductIdea;
  requirementsDefined: boolean;
  promptPrepared: boolean;
}): number {
  const { skills, approach, idea, requirementsDefined, promptPrepared } = params;
  const prepBonus = (requirementsDefined ? 14 : -10) + (promptPrepared ? 10 : -8);
  const researchBonus = idea.researchLevel * 6;
  const base =
    22 +
    0.42 * Math.min(100, skills.product.level) +
    0.28 * Math.min(100, skills.ai.level) +
    approach.clarityBonus +
    prepBonus +
    researchBonus -
    (idea.complexity - 1) * 7;
  return Math.round(clamp(base, 12, 100));
}

export function getStageRequiredHours(
  idea: ProductIdea,
  scopeId: MvpScopeId,
  stage: ProjectStage,
  agent: AIAgentDef,
  approach: DevApproachDef,
  ownedUpgrades: UpgradeId[]
): number {
  const scope = MVP_SCOPES[scopeId];
  const complexityMult = 1 + (idea.complexity - 1) * 0.25;
  const dualMonitorMult = ownedUpgrades.includes('dual_monitors') ? 0.85 : 1.0;

  let baseHours = 1;
  if (stage === 'ui_ux') baseHours = scope.uiUxHours;
  else if (stage === 'development') baseHours = scope.devHours;
  else if (stage === 'testing_debug') baseHours = scope.testHours;
  else return 1;

  const speedMult =
    stage === 'development'
      ? 1 / Math.max(0.75, Math.min(1.45, agent.speed))
      : 1.0;
  const raw =
    baseHours * complexityMult * approach.timeMult * speedMult * dualMonitorMult;

  if (stage === 'ui_ux') return Math.round(clamp(raw, 2, 4));
  if (stage === 'development') return Math.round(clamp(raw, 3, 10));
  if (stage === 'testing_debug') return Math.round(clamp(raw, 1, 4));
  return 1;
}

export function computeQuotaBurnPerSprint(
  agent: AIAgentDef,
  aiPlanId: AIPlanId,
  ownedUpgrades: UpgradeId[]
): number {
  const planEff = AI_PLANS[aiPlanId].quotaEfficiency;
  const playbookEff = ownedUpgrades.includes('prompt_playbook') ? 0.85 : 1.0;
  const raw = BALANCE.sprintHours * agent.quotaRatePerHour * planEff * playbookEff;
  return Math.round(raw * 100) / 100;
}

export function computeIncidentProbability(params: {
  idea: ProductIdea;
  approach: DevApproachDef;
  skills: Record<SkillId, SkillState>;
  clarity: number;
  ownedUpgrades: UpgradeId[];
}): number {
  const { idea, approach, skills, clarity, ownedUpgrades } = params;
  const avgCoreSkill =
    (Math.min(100, skills.design.level) +
      Math.min(100, skills.technical.level) +
      Math.min(100, skills.product.level) +
      Math.min(100, skills.ai.level)) /
    4;
  const qaDiscount = ownedUpgrades.includes('qa_sandbox') ? 0.75 : 1.0;

  const prob =
    (BALANCE.defectBaseRate +
      (idea.complexity - 1) * 0.12 -
      avgCoreSkill * BALANCE.skillDefectReduction -
      clarity * BALANCE.clarityDefectReduction) *
    approach.defectRiskMult *
    qaDiscount;

  return clamp(prob, 0.08, 0.92);
}

function deterministicJitter(seed: string, metric: QualityMetricId): number {
  const input = `${seed}:${metric}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (Math.abs(hash) % 5) - 2;
}

export function getRelevantSkillForMetric(
  metric: QualityMetricId,
  skills: Record<SkillId, SkillState>
): { score: number; primarySkill: SkillId } {
  const d = effectiveSkillLevel(skills.design.level);
  const t = effectiveSkillLevel(skills.technical.level);
  const p = effectiveSkillLevel(skills.product.level);
  const b = effectiveSkillLevel(skills.business.level);
  const a = effectiveSkillLevel(skills.ai.level);

  switch (metric) {
    case 'visualDesign':
      return { score: 0.85 * d + 0.15 * a, primarySkill: 'design' };
    case 'userExperience':
      return { score: 0.55 * d + 0.45 * p, primarySkill: d <= p ? 'design' : 'product' };
    case 'functionality':
      return { score: 0.70 * t + 0.30 * p, primarySkill: 'technical' };
    case 'stability':
      return { score: 0.75 * t + 0.25 * a, primarySkill: 'technical' };
    case 'performance':
      return {
        score: 0.75 * t + 0.15 * a + 0.10 * p,
        primarySkill: 'technical',
      };
    case 'marketFit':
      return { score: 0.55 * p + 0.45 * b, primarySkill: p <= b ? 'product' : 'business' };
  }
}

export function scoreToGrade(score: number): QualityReport['grade'] {
  if (score >= 90) return 'A+';
  if (score >= 82) return 'A';
  if (score >= 74) return 'B+';
  if (score >= 66) return 'B';
  if (score >= 58) return 'C+';
  if (score >= 50) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}

export function getFeedbackMessage(
  metric: QualityMetricId,
  severity: DiagnosticFeedback['severity'],
  locale: Locale
): string {
  const fb = getDict(locale).feedback;
  if (severity === 'strength') return fb.strengthAll;

  const keyMap: Record<
    QualityMetricId,
    { critical: keyof typeof fb; warning: keyof typeof fb }
  > = {
    visualDesign: { critical: 'visualDesignCritical', warning: 'visualDesignWarning' },
    userExperience: { critical: 'userExperienceCritical', warning: 'userExperienceWarning' },
    functionality: { critical: 'functionalityCritical', warning: 'functionalityWarning' },
    stability: { critical: 'stabilityCritical', warning: 'stabilityWarning' },
    performance: { critical: 'performanceCritical', warning: 'performanceWarning' },
    marketFit: { critical: 'marketFitCritical', warning: 'marketFitWarning' },
  };
  return fb[keyMap[metric][severity]];
}

const RECOMMENDED_SKILL_BY_METRIC: Record<QualityMetricId, SkillId> = {
  visualDesign: 'design',
  userExperience: 'design',
  functionality: 'technical',
  stability: 'technical',
  performance: 'technical',
  marketFit: 'business',
};

export function evaluateProductQuality(params: {
  idea: ProductIdea;
  scopeId: MvpScopeId;
  agent: AIAgentDef;
  approach: DevApproachDef;
  skills: Record<SkillId, SkillState>;
  ownedUpgrades: UpgradeId[];
  requirementsDefined: boolean;
  promptPrepared: boolean;
  uiUxDone?: boolean;
  incidents: DevIncident[];
  seed?: string;
  locale?: Locale;
}): QualityReport {
  const {
    idea,
    scopeId,
    agent,
    approach,
    skills,
    ownedUpgrades,
    requirementsDefined,
    promptPrepared,
    uiUxDone = true,
    incidents,
    seed = idea.id,
    locale = 'vi',
  } = params;

  const scope = MVP_SCOPES[scopeId];
  const hasPlaybook = ownedUpgrades.includes('prompt_playbook');
  const hasQaBench = ownedUpgrades.includes('qa_sandbox');
  const effectiveAiSkill = Math.min(100, skills.ai.level + (hasPlaybook ? 8 : 0));

  const clarity = computeRequirementsClarity({
    skills,
    approach,
    idea,
    requirementsDefined,
    promptPrepared,
  });
  const clarityContribution = (clarity - 50) * 0.16;

  const incidentPenalties: Partial<Record<QualityMetricId, number>> = {};
  for (const inc of incidents) {
    if (!inc.resolved || inc.resolutionMethod === 'ship_known') {
      incidentPenalties[inc.affectedMetric] =
        (incidentPenalties[inc.affectedMetric] ?? 0) + inc.penalty;
    }
  }

  const metrics = {} as Record<QualityMetricId, number>;

  for (const metric of QUALITY_METRIC_ORDER) {
    const { score: relevantSkill } = getRelevantSkillForMetric(metric, skills);
    const aiBase =
      metric === 'stability' || metric === 'performance'
        ? agent.reliability
        : agent.outputCapability;
    const aiRaw = aiBase + (agent.specialtyBonus[metric] ?? 0);

    const aiControlMultiplier =
      0.42 +
      0.36 * (effectiveAiSkill / 100) +
      0.22 * (relevantSkill / 100) +
      (hasPlaybook ? 0.05 : 0);

    const aiEffective = aiRaw * aiControlMultiplier;
    const upgradeBonus = metric === 'stability' && hasQaBench ? 7 : 0;
    const researchFitBonus =
      metric === 'marketFit' ? idea.researchLevel * 5 : idea.researchLevel * 1.5;
    const uiUxBonus =
      uiUxDone && (metric === 'visualDesign' || metric === 'userExperience') ? 4 : 0;
    const penalty = incidentPenalties[metric] ?? 0;
    const jitter = deterministicJitter(seed, metric);

    const rawScore =
      22 +
      0.58 * relevantSkill * approach.skillLeverage +
      0.42 * aiEffective +
      idea.complexityOffset +
      scope.scopeQualityBonus * 0.5 +
      scope.complexityPenalty +
      approach.metricMods[metric] +
      clarityContribution +
      upgradeBonus +
      researchFitBonus +
      uiUxBonus -
      penalty +
      jitter;

    metrics[metric] = Math.round(clamp(rawScore, 10, 100));
  }

  let weightedSum = 0;
  let weightTotal = 0;
  for (const metric of QUALITY_METRIC_ORDER) {
    const w = idea.metricWeights[metric] ?? 0;
    weightedSum += metrics[metric] * w;
    weightTotal += w;
  }

  const overallScore = Math.round(
    clamp(weightTotal > 0 ? weightedSum / weightTotal : 45, 10, 100)
  );
  const grade = scoreToGrade(overallScore);

  const sortedMetrics = [...QUALITY_METRIC_ORDER].sort(
    (a, b) => metrics[a] - metrics[b]
  );

  const feedback: DiagnosticFeedback[] = [];
  for (const metric of sortedMetrics) {
    const val = metrics[metric];
    if (val < 56) {
      feedback.push({
        metric,
        severity: 'critical',
        message: getFeedbackMessage(metric, 'critical', locale),
        recommendedSkill: RECOMMENDED_SKILL_BY_METRIC[metric],
      });
    } else if (val < 74) {
      feedback.push({
        metric,
        severity: 'warning',
        message: getFeedbackMessage(metric, 'warning', locale),
        recommendedSkill: RECOMMENDED_SKILL_BY_METRIC[metric],
      });
    }
    if (feedback.length >= 3) break;
  }

  if (feedback.length === 0) {
    const bestMetric = sortedMetrics[sortedMetrics.length - 1];
    feedback.push({
      metric: bestMetric,
      severity: 'strength',
      message: getFeedbackMessage(bestMetric, 'strength', locale),
      recommendedSkill: getRelevantSkillForMetric(bestMetric, skills).primarySkill,
    });
  }

  return {
    metrics,
    overallScore,
    grade,
    requirementsClarity: clarity,
    feedback,
  };
}

export function computeMarketingAcquisition(
  campaign: MarketingCampaignDef,
  product: PublishedProduct,
  skills: Record<SkillId, SkillState>,
  seedNum: number
): { newUsers: number; retentionShift: number } {
  const businessBoost = 1 + Math.min(115, effectiveSkillLevel(skills.business.level)) * 0.018;
  const marketFitFactor = 0.65 + (product.report.metrics.marketFit / 100) * 0.7;
  const competitionDrag = 1 - (product.competitorPressure / 100) * 0.25;
  const channelDiscovery = DISTRIBUTION_CHANNELS[product.channelId].discoveryBonus;

  const span = campaign.baseReachMax - campaign.baseReachMin;
  const deterministicPick =
    campaign.baseReachMin + ((seedNum * 13 + product.daysLive * 7) % (span + 1));

  const newUsers = Math.max(
    2,
    Math.round(
      deterministicPick *
        businessBoost *
        marketFitFactor *
        competitionDrag *
        channelDiscovery *
        product.demandMultiplier *
        BALANCE.marketingEfficiency
    )
  );

  return {
    newUsers,
    retentionShift: campaign.retentionModifier,
  };
}

export function simulateProductDay(
  product: PublishedProduct,
  skills: Record<SkillId, SkillState>,
  ownedUpgrades: UpgradeId[],
  studioTier: StudioTier
): {
  nextProduct: PublishedProduct;
  dailyRevenue: number;
  dailyExpenses: number;
  dailyNet: number;
} {
  const { metrics, overallScore } = product.report;
  const bugPenalty = product.knownBugs * 0.06;

  const qualityRetentionBase =
    0.58 +
    (metrics.userExperience * 0.12 +
      product.stability * 0.12 +
      metrics.marketFit * 0.12 +
      metrics.performance * 0.06) /
      100 -
    bugPenalty;
  const retentionRate = clamp(
    Math.round(qualityRetentionBase * 100) / 100,
    0.35,
    0.96
  );
  const churnRate = Math.round((1 - retentionRate) * 100) / 100;

  const rawRating =
    1.8 + (overallScore / 100) * 2.9 - product.knownBugs * 0.35;
  const rating = Math.round(clamp(rawRating, 1.0, 5.0) * 10) / 10;

  const retainedUsers = Math.round(product.activeUsers * retentionRate);
  const organicNew =
    product.activeUsers > 0 && rating >= 3.6
      ? Math.max(
          0,
          Math.round(
            product.activeUsers *
              0.03 *
              ((rating - 3.3) / 1.7) *
              product.demandMultiplier
          )
        )
      : 0;

  const nextActiveUsers = Math.max(0, retainedUsers + organicNew);
  const nextTotalUsers = product.totalUsers + organicNew;

  const businessMult = 1 + Math.min(115, effectiveSkillLevel(skills.business.level)) * 0.008;
  const studioMult = studioTier === 'micro_studio' ? 1.15 : 1.0;
  const dailyRevenue =
    Math.round(
      nextActiveUsers *
        BALANCE.revenuePerActiveUserPerDay *
        product.monetizationPotential *
        (0.75 + 0.5 * (metrics.marketFit / 100)) *
        businessMult *
        studioMult *
        100
    ) / 100;

  const scalerMult = ownedUpgrades.includes('cloud_autoscaler') ? 0.75 : 1.0;
  const dailyServerCost =
    Math.round(
      (nextActiveUsers / 100) * BALANCE.serverCostPer100UsersPerDay * scalerMult * 100
    ) / 100;
  const dailyMaintenanceCost =
    Math.round(
      BALANCE.baseMaintenancePerDay *
        (1.25 - 0.5 * (product.stability / 100)) *
        scalerMult *
        100
    ) / 100;

  const dailyExpenses =
    Math.round((dailyServerCost + dailyMaintenanceCost) * 100) / 100;
  const dailyNet = Math.round((dailyRevenue - dailyExpenses) * 100) / 100;

  const nextDaysLive = product.daysLive + 1;
  let demandMultiplier = product.demandMultiplier;
  let demandTrend = product.demandTrend;
  if (nextDaysLive % 5 === 0) {
    const wave = Math.sin(nextDaysLive * 0.7 + product.marketDemand);
    if (wave > 0.35) {
      demandMultiplier = clamp(
        Math.round((demandMultiplier + 0.06) * 100) / 100,
        0.7,
        1.35
      );
      demandTrend = 'rising';
    } else if (wave < -0.35) {
      demandMultiplier = clamp(
        Math.round((demandMultiplier - 0.05) * 100) / 100,
        0.7,
        1.35
      );
      demandTrend = 'cooling';
    } else {
      demandTrend = 'steady';
    }
  }

  return {
    nextProduct: {
      ...product,
      totalUsers: nextTotalUsers,
      activeUsers: nextActiveUsers,
      newUsersLastDay: organicNew,
      retentionRate,
      churnRate,
      rating,
      dailyRevenue,
      dailyServerCost,
      dailyMaintenanceCost,
      demandMultiplier,
      demandTrend,
      daysLive: nextDaysLive,
      lifetimeRevenue:
        Math.round((product.lifetimeRevenue + dailyRevenue) * 100) / 100,
      lifetimeExpenses:
        Math.round((product.lifetimeExpenses + dailyExpenses) * 100) / 100,
    },
    dailyRevenue,
    dailyExpenses,
    dailyNet,
  };
}

export function computeWeeklyLivingExpenses(
  aiPlanId: AIPlanId,
  publishedProducts: PublishedProduct[],
  worldStage?: WorldStageId
): {
  rent: number;
  food: number;
  internet: number;
  equipment: number;
  aiPlan: number;
  channelHosting: number;
  total: number;
} {
  const effExpenses = getEffectiveWeeklyExpenses();
  const { food, internet, equipment } = effExpenses;
  const stageRent = getWorldStageSpec(worldStage).weeklyRent;
  const rent = worldStage
    ? isDemoEdition()
      ? Math.min(stageRent, effExpenses.rent)
      : stageRent
    : effExpenses.rent;
  const aiPlan = AI_PLANS[aiPlanId].weeklyCost;
  const channelHosting = publishedProducts.reduce(
    (sum, p) => sum + DISTRIBUTION_CHANNELS[p.channelId].weeklyHostingCost,
    0
  );
  return {
    rent,
    food,
    internet,
    equipment,
    aiPlan,
    channelHosting,
    total: rent + food + internet + equipment + aiPlan + channelHosting,
  };
}
