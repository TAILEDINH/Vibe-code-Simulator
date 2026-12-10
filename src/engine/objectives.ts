import { getActiveSubscriptions } from '../core/ai';
import { DevView, GameState, WindowId } from '../types/game';

export interface GuidedObjective {
  stepIndex: number;
  totalSteps: number;
  titleKey:
    | 'step1Title'
    | 'step2Title'
    | 'step3Title'
    | 'step4Title'
    | 'step5Title'
    | 'step6Title'
    | 'step7Title'
    | 'step8Title'
    | 'step9Title'
    | 'step10Title'
    | 'step11Title';
  detailKey:
    | 'step1Detail'
    | 'step2Detail'
    | 'step3Detail'
    | 'step4Detail'
    | 'step5Detail'
    | 'step6Detail'
    | 'step7Detail'
    | 'step8Detail'
    | 'step9Detail'
    | 'step10Detail'
    | 'step11Detail';
  ctaKey:
    | 'step1Cta'
    | 'step2Cta'
    | 'step3Cta'
    | 'step4Cta'
    | 'step5Cta'
    | 'step6Cta'
    | 'step7Cta'
    | 'step8Cta'
    | 'step9Cta'
    | 'step10Cta'
    | 'step11Cta';
  targetWindow: WindowId;
  targetDevView?: DevView;
}

export function getCurrentObjective(state: GameState): GuidedObjective {
  const totalSteps = 11;
  const hasActiveAccount =
    getActiveSubscriptions(state.aiCore).length > 0 || state.aiPlanId !== 'none';

  if (state.totalJobsCompleted === 0 && state.money < 160 && !hasActiveAccount) {
    return {
      stepIndex: 1,
      totalSteps,
      titleKey: 'step1Title',
      detailKey: 'step1Detail',
      ctaKey: 'step1Cta',
      targetWindow: 'work',
    };
  }

  if (!hasActiveAccount && !state.activeProject && state.studioProjects.length === 0) {
    return {
      stepIndex: 2,
      totalSteps,
      titleKey: 'step2Title',
      detailKey: 'step2Detail',
      ctaKey: 'step2Cta',
      targetWindow: 'ai_agents',
    };
  }

  const anyResearched = state.ideas.some((i) => i.researchLevel >= 1);
  if (!anyResearched && !state.activeProject && state.completedProjects.length === 0) {
    return {
      stepIndex: 3,
      totalSteps,
      titleKey: 'step3Title',
      detailKey: 'step3Detail',
      ctaKey: 'step3Cta',
      targetWindow: 'development',
      targetDevView: 'ideas',
    };
  }

  if (state.activeProject) {
    const st = state.activeProject.stage;
    if (st === 'scope') {
      return {
        stepIndex: 4,
        totalSteps,
        titleKey: 'step4Title',
        detailKey: 'step4Detail',
        ctaKey: 'step4Cta',
        targetWindow: 'development',
        targetDevView: 'project',
      };
    }
    if (st === 'ui_ux') {
      return {
        stepIndex: 5,
        totalSteps,
        titleKey: 'step5Title',
        detailKey: 'step5Detail',
        ctaKey: 'step5Cta',
        targetWindow: 'development',
        targetDevView: 'project',
      };
    }
    if (st === 'development') {
      return {
        stepIndex: 6,
        totalSteps,
        titleKey: 'step6Title',
        detailKey: 'step6Detail',
        ctaKey: 'step6Cta',
        targetWindow: 'development',
        targetDevView: 'project',
      };
    }
    if (st === 'testing_debug') {
      return {
        stepIndex: 7,
        totalSteps,
        titleKey: 'step7Title',
        detailKey: 'step7Detail',
        ctaKey: 'step7Cta',
        targetWindow: 'development',
        targetDevView: 'project',
      };
    }
    return {
      stepIndex: 8,
      totalSteps,
      titleKey: 'step8Title',
      detailKey: 'step8Detail',
      ctaKey: 'step8Cta',
      targetWindow: 'development',
      targetDevView: 'project',
    };
  }

  if (
    state.publishedProducts.length > 0 &&
    state.publishedProducts.every((p) => p.activeUsers === 0)
  ) {
    return {
      stepIndex: 9,
      totalSteps,
      titleKey: 'step9Title',
      detailKey: 'step9Detail',
      ctaKey: 'step9Cta',
      targetWindow: 'products',
    };
  }

  if (state.completedCourseIds.length === 0) {
    return {
      stepIndex: 10,
      totalSteps,
      titleKey: 'step10Title',
      detailKey: 'step10Detail',
      ctaKey: 'step10Cta',
      targetWindow: 'academy',
    };
  }

  return {
    stepIndex: 11,
    totalSteps,
    titleKey: 'step11Title',
    detailKey: 'step11Detail',
    ctaKey: 'step11Cta',
    targetWindow: 'development',
    targetDevView: 'ideas',
  };
}
