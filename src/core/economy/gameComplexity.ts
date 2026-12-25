import type {
  GameComplexityAssessment,
  GameComplexityFactors,
} from './types';

export const DEFAULT_GAME_COMPLEXITY_FACTORS: GameComplexityFactors = {
  visualDimension: '2d',
  artScope: 'stylized',
  worldScale: 'medium',
  systemsDepth: 'moderate',
  aiBehavior: 'basic',
  networking: 'offline',
  liveOps: false,
  proceduralGen: false,
  ugcSupport: false,
  crossPlatform: false,
  antiCheat: false,
  localizationScope: 'bilingual',
};

/**
 * Independent Game Project Complexity assessment.
 * Strictly measures production difficulty, cost, dev time, QA load, infra & quality bar.
 * NEVER inflates market size (TAM/SAM/SOM) — complexity defines feasibility, not demand.
 */
export function assessGameProjectComplexity(
  rawFactors?: Partial<GameComplexityFactors>
): GameComplexityAssessment {
  const f: GameComplexityFactors = {
    ...DEFAULT_GAME_COMPLEXITY_FACTORS,
    ...(rawFactors ?? {}),
  };

  let score = 10;

  if (f.visualDimension === '2_5d') score += 8;
  else if (f.visualDimension === '3d') score += 18;

  if (f.artScope === 'stylized') score += 6;
  else if (f.artScope === 'realistic') score += 14;

  if (f.worldScale === 'medium') score += 7;
  else if (f.worldScale === 'large') score += 14;
  else if (f.worldScale === 'open_world') score += 22;

  if (f.systemsDepth === 'moderate') score += 7;
  else if (f.systemsDepth === 'deep') score += 14;

  if (f.aiBehavior === 'tactical') score += 6;
  else if (f.aiBehavior === 'emergent') score += 12;

  if (f.networking === 'coop') score += 9;
  else if (f.networking === 'realtime_mp') score += 16;
  else if (f.networking === 'mmo') score += 24;

  if (f.liveOps) score += 8;
  if (f.proceduralGen) score += 6;
  if (f.ugcSupport) score += 7;
  if (f.crossPlatform) score += 9;
  if (f.antiCheat) score += 6;
  if (f.localizationScope === 'global_15') score += 6;

  score = Math.max(5, Math.min(100, Math.round(score)));

  const tier: GameComplexityAssessment['tier'] =
    score < 25
      ? 'prototype'
      : score < 42
      ? 'low'
      : score < 62
      ? 'moderate'
      : score < 80
      ? 'high'
      : 'very_high';

  const tierLabels: Record<GameComplexityAssessment['tier'], { en: string; vi: string }> = {
    prototype: { en: 'Small / Prototype', vi: 'Nhỏ / Prototype' },
    low: { en: 'Low Complexity', vi: 'Độ phức tạp Thấp' },
    moderate: { en: 'Moderate Complexity', vi: 'Độ phức tạp Vừa' },
    high: { en: 'High Complexity', vi: 'Độ phức tạp Cao' },
    very_high: { en: 'Very High Complexity', vi: 'Độ phức tạp Rất cao' },
  };

  const estimatedDevWeeks = Math.round(6 + Math.pow(score / 100, 1.55) * 140);
  const recommendedTeamSize = Math.max(1, Math.round(1 + Math.pow(score / 100, 1.65) * 34));
  const estimatedDevCostUsd = Math.round(estimatedDevWeeks * recommendedTeamSize * 1_650);
  const qaLoadMultiplier = Math.round((1 + (score / 100) * 1.8) * 100) / 100;
  const infraMonthlyUsd =
    f.networking === 'mmo'
      ? 14_000
      : f.networking === 'realtime_mp'
      ? 4_200
      : f.networking === 'coop'
      ? 650
      : f.liveOps
      ? 900
      : 50;
  const qualityBarRequired = Math.min(96, Math.round(52 + score * 0.4));
  const riskLevel: GameComplexityAssessment['riskLevel'] =
    score < 35 ? 'low' : score < 62 ? 'moderate' : score < 80 ? 'high' : 'extreme';

  return {
    score,
    tier,
    labelEn: tierLabels[tier].en,
    labelVi: tierLabels[tier].vi,
    estimatedDevWeeks,
    estimatedDevCostUsd,
    recommendedTeamSize,
    qaLoadMultiplier,
    infraMonthlyUsd,
    qualityBarRequired,
    riskLevel,
    factors: f,
  };
}
