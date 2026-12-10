import { describe, expect, it } from 'vitest';
import { AI_AGENTS, AI_AGENT_LIST } from '../../data/agents';
import { DEV_APPROACHES } from '../../data/approaches';
import { STARTER_IDEAS } from '../../data/ideas';
import { MARKETING_CAMPAIGNS } from '../../data/marketing';
import {
  computeIncidentProbability,
  computeMarketingAcquisition,
  computeRequirementsClarity,
  evaluateProductQuality,
  simulateProductDay,
} from '../formulas';
import { PublishedProduct, SkillId, SkillState } from '../../types/game';

function makeSkills(level: number): Record<SkillId, SkillState> {
  const mk = (): SkillState => ({
    level,
    xp: 0,
    totalXpFromProjects: 0,
    totalXpFromCourses: 0,
  });
  return {
    design: mk(),
    technical: mk(),
    product: mk(),
    business: mk(),
    ai: mk(),
  };
}

describe('Core Philosophy & Redesign Formulas', () => {
  const idea = STARTER_IDEAS[1]; // CalmSprint Daily Focus Planner

  it('Advanced AI + weak skills scores noticeably lower than Basic AI + strong skills', () => {
    const weakSkills = makeSkills(10);
    const strongSkills = makeSkills(68);

    const fastWeakReport = evaluateProductQuality({
      idea,
      scopeId: 'lean_mvp',
      agent: AI_AGENTS.nova_advanced,
      approach: DEV_APPROACHES.structured,
      skills: weakSkills,
      ownedUpgrades: [],
      requirementsDefined: false,
      promptPrepared: false,
      incidents: [],
    });

    const slowStrongReport = evaluateProductQuality({
      idea,
      scopeId: 'lean_mvp',
      agent: AI_AGENTS.sparky_basic,
      approach: DEV_APPROACHES.structured,
      skills: strongSkills,
      ownedUpgrades: [],
      requirementsDefined: true,
      promptPrepared: true,
      incidents: [],
    });

    expect(slowStrongReport.overallScore).toBeGreaterThan(
      fastWeakReport.overallScore + 20
    );
    expect(slowStrongReport.overallScore).toBeGreaterThanOrEqual(72);
  });

  it('Higher player skills & requirements clarity materially reduce development incident probability', () => {
    const weakSkills = makeSkills(10);
    const skilled = makeSkills(55);

    const lowClarity = computeRequirementsClarity({
      skills: weakSkills,
      approach: DEV_APPROACHES.quick_vibe,
      idea,
      requirementsDefined: false,
      promptPrepared: false,
    });
    const highClarity = computeRequirementsClarity({
      skills: skilled,
      approach: DEV_APPROACHES.quality_focused,
      idea,
      requirementsDefined: true,
      promptPrepared: true,
    });

    const pHigh = computeIncidentProbability({
      idea,
      approach: DEV_APPROACHES.quick_vibe,
      skills: weakSkills,
      clarity: lowClarity,
      ownedUpgrades: [],
    });
    const pLow = computeIncidentProbability({
      idea,
      approach: DEV_APPROACHES.quality_focused,
      skills: skilled,
      clarity: highClarity,
      ownedUpgrades: ['qa_sandbox'],
    });

    expect(pLow).toBeLessThan(pHigh * 0.45);
  });

  it('Separates marketing acquisition from product retention (mediocre product churns faster)', () => {
    const skills = makeSkills(22);
    const ads = MARKETING_CAMPAIGNS.find((c) => c.id === 'mkt_ads')!;

    const baseProd: PublishedProduct = {
      id: 'p1',
      name: 'Test App',
      category: 'productivity',
      categoryLabel: 'Productivity Tool',
      version: 'v1.0',
      channelId: 'personal_site',
      publishedDay: 1,
      report: evaluateProductQuality({
        idea,
        scopeId: 'lean_mvp',
        agent: AI_AGENTS.sparky_basic,
        approach: DEV_APPROACHES.quick_vibe,
        skills: makeSkills(10),
        ownedUpgrades: [],
        requirementsDefined: false,
        promptPrepared: false,
        incidents: [],
      }),
      marketDemand: 75,
      monetizationPotential: 1.0,
      competitorPressure: 50,
      totalUsers: 0,
      activeUsers: 0,
      newUsersLastDay: 0,
      retentionRate: 0.7,
      churnRate: 0.3,
      rating: 3.0,
      dailyRevenue: 0,
      dailyServerCost: 0,
      dailyMaintenanceCost: 0,
      stability: 35,
      demandMultiplier: 1.0,
      demandTrend: 'steady',
      knownBugs: 2,
      daysLive: 1,
      lifetimeRevenue: 0,
      lifetimeExpenses: 0,
      updateHistory: [],
    };

    // Paid ads bring users even to a buggy product
    const acq = computeMarketingAcquisition(ads, baseProd, skills, 5);
    expect(acq.newUsers).toBeGreaterThan(20);

    // Daily simulation shows low retention / high churn on buggy mediocre product vs polished one
    const mediocreSim = simulateProductDay(
      { ...baseProd, activeUsers: 100, totalUsers: 100 },
      skills,
      [],
      'freelance_dev'
    );
    const polishedReport = evaluateProductQuality({
      idea,
      scopeId: 'standard_v1',
      agent: AI_AGENTS.sentinel_qa,
      approach: DEV_APPROACHES.quality_focused,
      skills: makeSkills(55),
      ownedUpgrades: ['qa_sandbox'],
      requirementsDefined: true,
      promptPrepared: true,
      incidents: [],
    });
    const polishedSim = simulateProductDay(
      {
        ...baseProd,
        report: polishedReport,
        stability: polishedReport.metrics.stability,
        knownBugs: 0,
        activeUsers: 100,
        totalUsers: 100,
      },
      skills,
      [],
      'freelance_dev'
    );

    expect(polishedSim.nextProduct.retentionRate).toBeGreaterThan(
      mediocreSim.nextProduct.retentionRate + 0.15
    );
    expect(polishedSim.nextProduct.activeUsers).toBeGreaterThan(
      mediocreSim.nextProduct.activeUsers
    );
  });

  it('All AI Agents preserve distinct role and silhouetteTag identities', () => {
    const silhouettes = new Set(AI_AGENT_LIST.map((a) => a.silhouetteTag));
    expect(silhouettes.size).toBe(AI_AGENT_LIST.length);
  });
});
