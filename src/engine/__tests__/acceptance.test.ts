import { describe, expect, it } from 'vitest';
import {
  advanceDay,
  beginDevelopmentStage,
  configureProjectScope,
  createInitialState,
  doJob,
  enrollCourse,
  fastForwardGameSimulation,
  prepareDeployment,
  prepareProjectSpec,
  publishPersonalProject,
  researchIdea,
  resolveIncident,
  runMarketingCampaign,
  selectAiPlan,
  startPersonalProject,
  studyCourseModule,
  workOnProject,
} from '../simulation';
import { getCurrentObjective } from '../objectives';
import { migrateLegacyV1Save, parseAndApplyOffline } from '../storage';
import { SKILL_ORDER } from '../../data/skills';

describe('First-Week Pacing & 20-Step Acceptance Scenario (Vietnamese Default)', () => {
  it('progresses coherently through guided objectives, survival, 5h AI quota, UI/UX, Build, Test/Debug, Deploy Prep, 0-user launch, marketing, learning, and Project #2', () => {
    let state = createInitialState(1_000_000);
    expect(state.locale).toBe('vi-VN');
    expect(state.money).toBe(120);
    expect(getCurrentObjective(state).stepIndex).toBe(1);

    // Work shifts to earn money and pay Week 1 expenses
    state = doJob(state, 'job_cafe').state;
    state = doJob(state, 'job_office').state;
    expect(state.money).toBe(276);

    for (let d = 0; d < 7; d += 1) {
      state = advanceDay(state).state;
    }
    expect(state.calendar.week).toBe(2);
    expect(state.lastWeeklyExpensesPaid).toBe(235);
    state = doJob(state, 'job_office').state; // +88 -> 129

    // Objective 2: Subscribe to Starter AI Plan (5h weekly quota)
    expect(getCurrentObjective(state).stepIndex).toBe(2);
    state = selectAiPlan(state, 'starter').state;
    expect(state.weeklyQuotaRemaining).toBe(5);
    expect(getCurrentObjective(state).stepIndex).toBe(3);

    // Objective 3: Research Idea
    const ideaId = state.ideas[0].id;
    state = researchIdea(state, ideaId, true).state;
    expect(state.ideas[0].researchLevel).toBe(1);

    // Objective 4: Plan MVP
    state = startPersonalProject(state, ideaId).state;
    expect(getCurrentObjective(state).stepIndex).toBe(4);
    state = configureProjectScope(state, {
      scopeId: 'lean_mvp',
      agentId: 'sparky_basic',
      approachId: 'quick_vibe',
    }).state;
    state = prepareProjectSpec(state, 'requirements').state;
    state = beginDevelopmentStage(state).state;

    // Objectives 5-7: UI/UX -> Development -> Testing & Debugging (zero redundant cash sprint fees!)
    expect(state.activeProject?.stage).toBe('ui_ux');
    const moneyBeforeSprints = state.money;
    let safety = 0;
    while (state.activeProject && state.activeProject.stage !== 'deployment' && safety < 25) {
      safety += 1;
      if (state.calendar.hoursRemaining < 4 || state.calendar.energy < 25) {
        state = advanceDay(state).state;
      }
      const openInc = state.activeProject?.incidents.find((i) => !i.resolved);
      if (openInc) {
        state = resolveIncident(state, openInc.id, 'manual').state;
        continue;
      }
      const mode = state.weeklyQuotaRemaining >= 2 ? 'ai_sprint' : 'manual_sprint';
      state = workOnProject(state, mode).state;
    }

    // No extra per-sprint cash charges were deducted during AI sprints
    expect(state.money).toBe(moneyBeforeSprints);
    expect(state.activeProject?.stage).toBe('deployment');
    expect(state.activeProject!.incidents.length).toBeGreaterThanOrEqual(1);

    // Objective 8: Deployment Prep (1h) + Publish at 0 users
    state = prepareDeployment(state).state;
    expect(state.activeProject?.deploymentPrepped).toBe(true);
    const firstReport = state.activeProject!.report!;
    expect(firstReport).toBeTruthy();

    state = publishPersonalProject(state, 'personal_site').state;
    expect(state.publishedProducts).toHaveLength(1);
    expect(state.publishedProducts[0].activeUsers).toBe(0);
    expect(getCurrentObjective(state).stepIndex).toBe(9);

    // Objective 9: Marketing -> initial users -> daily revenue
    if (state.calendar.hoursRemaining < 5 || state.calendar.energy < 30) {
      state = advanceDay(state).state;
    }
    const prodId = state.publishedProducts[0].id;
    state = runMarketingCampaign(state, prodId, 'mkt_community').state;
    state = runMarketingCampaign(state, prodId, 'mkt_social').state;
    expect(state.publishedProducts[0].activeUsers).toBeGreaterThan(15);

    state = advanceDay(state).state;
    expect(state.publishedProducts[0].dailyRevenue).toBeGreaterThan(0);

    // Objective 10: Course graduation
    expect(getCurrentObjective(state).stepIndex).toBe(10);
    state = doJob(state, 'job_office').state;
    state = doJob(state, 'job_cafe').state;
    const designBefore = state.skills.design.level;
    state = enrollCourse(state, 'course_design_1').state;
    while (state.activeCourse) {
      if (state.calendar.energy < 20) {
        state = advanceDay(state).state;
      }
      state = studyCourseModule(state).state;
      // Study progresses on GameClock instead of jumping time instantly
      state = fastForwardGameSimulation(state, 180).state;
    }
    expect(state.skills.design.level).toBeGreaterThan(designBefore);

    const practicalXp = SKILL_ORDER.reduce(
      (s, k) => s + state.skills[k].totalXpFromProjects,
      0
    );
    const courseXp = SKILL_ORDER.reduce(
      (s, k) => s + state.skills[k].totalXpFromCourses,
      0
    );
    expect(practicalXp).toBeGreaterThan(courseXp * 2);

    // Objective 11: Project #2 visibly outperforms Project #1
    const idea2Id = state.ideas[1].id;
    state = researchIdea(state, idea2Id, false).state;
    state = researchIdea(state, idea2Id, false).state;
    state = startPersonalProject(state, idea2Id).state;
    state = configureProjectScope(state, {
      scopeId: 'standard_v1',
      agentId: 'sparky_basic',
      approachId: 'structured',
    }).state;
    state = prepareProjectSpec(state, 'requirements').state;
    state = prepareProjectSpec(state, 'prompt').state;
    state = beginDevelopmentStage(state).state;

    let steps2 = 0;
    while (state.activeProject && state.activeProject.stage !== 'deployment' && steps2 < 35) {
      steps2 += 1;
      if (state.calendar.hoursRemaining < 4 || state.calendar.energy < 25) {
        state = advanceDay(state).state;
      }
      const openInc = state.activeProject?.incidents.find((i) => !i.resolved);
      if (openInc) {
        state = resolveIncident(state, openInc.id, 'manual').state;
        continue;
      }
      const mode = state.weeklyQuotaRemaining >= 2 ? 'ai_sprint' : 'manual_sprint';
      state = workOnProject(state, mode).state;
    }

    state = prepareDeployment(state).state;
    const secondReport = state.activeProject!.report!;
    expect(secondReport.overallScore).toBeGreaterThan(firstReport.overallScore + 8);

    // Save v2 round-trip & v1 migration (GameClock-only: wall-clock offline gap produces no offline simulation)
    const rawV2 = JSON.stringify({ ...state, lastSavedAt: 2_000_000 });
    const reloaded = parseAndApplyOffline(rawV2, 2_000_000 + 360 * 1000);
    expect(reloaded.state.locale).toBe('vi');
    expect(reloaded.offlineSummary).toBeNull();

    const migrated = migrateLegacyV1Save(
      JSON.stringify({
        money: 450,
        reputation: 12,
        skills: { design: { level: 24 } },
        ownedUpgrades: ['dual_monitors'],
      })
    );
    expect(migrated).not.toBeNull();
    expect(migrated!.locale).toBe('vi');
  });
});
