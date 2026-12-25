import { validateResearchReportIntegrity } from '../core/economy/researchValidator';
import { getActiveSubscriptions } from '../core/ai';
import {
  DEMO_ALLOWED_LESSON_IDS,
  getDemoLaunchesCompleted,
  isDemoEdition,
} from '../core/demo';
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
  demoOverrideId?:
    | 'demo_complete'
    | 'active_product_1'
    | 'active_product_2'
    | 'first_product'
    | 'academy_lesson'
    | 'second_product';
  demoOverrideTitleParam?: string;
  overrideTitleEn?: string;
  overrideTitleVi?: string;
  overrideDetailEn?: string;
  overrideDetailVi?: string;
  overrideCtaEn?: string;
  overrideCtaVi?: string;
}

function getDemoObjective(state: GameState): GuidedObjective {
  const totalSteps = 6;
  const hasActiveAccount =
    getActiveSubscriptions(state.aiCore).length > 0 || state.aiPlanId !== 'none';
  const launchedCount = getDemoLaunchesCompleted(state);
  const activeStudioProj = (state.studioProjects ?? []).find(
    (p) =>
      p.state !== 'completed' &&
      p.state !== 'cancelled' &&
      p.state !== 'failed'
  );

  // Stage F — Demo Completed (2/2 launched)
  if (state.demoState?.demoCompleted || launchedCount >= 2) {
    return {
      stepIndex: 6,
      totalSteps,
      titleKey: 'step11Title',
      detailKey: 'step11Detail',
      ctaKey: 'step11Cta',
      targetWindow: 'products',
      demoOverrideId: 'demo_complete',
      overrideTitleEn: 'Demo Complete — 2/2 Products Launched',
      overrideTitleVi: 'Hoàn thành Demo — Đã phát hành 2/2 Sản phẩm',
      overrideDetailEn:
        'You built and launched two software products! Review your reports or wishlist the Full Game on Steam.',
      overrideDetailVi:
        'Bạn đã xây dựng và phát hành 2 sản phẩm phần mềm! Xem lại báo cáo hoặc Wishlist Bản Đầy Đủ trên Steam.',
      overrideCtaEn: 'Review Products & Reports',
      overrideCtaVi: 'Xem Sản phẩm & Báo cáo',
    };
  }

  // Stage A — Starting Out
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

  // Stage B / E — Active Product Development (Studio or Personal)
  if (activeStudioProj) {
    const isSecond = launchedCount >= 1;
    return {
      stepIndex: isSecond ? 5 : 3,
      totalSteps,
      titleKey: 'step6Title',
      detailKey: 'step6Detail',
      ctaKey: 'step6Cta',
      targetWindow: 'development',
      targetDevView: 'project',
      demoOverrideId: isSecond ? 'active_product_2' : 'active_product_1',
      demoOverrideTitleParam: activeStudioProj.title,
      overrideTitleEn: isSecond
        ? `Build & launch Product #2: ${activeStudioProj.title}`
        : `Develop Product #1: ${activeStudioProj.title}`,
      overrideTitleVi: isSecond
        ? `Phát triển & ra mắt Sản phẩm #2: ${activeStudioProj.title}`
        : `Phát triển Sản phẩm #1: ${activeStudioProj.title}`,
      overrideDetailEn:
        'Guide planning, UI/UX, implementation, QA fixes, and release decisions to launch your product.',
      overrideDetailVi:
        'Điều phối lập kế hoạch, UI/UX, lập trình, sửa lỗi QA và nghiệm thu để phát hành sản phẩm.',
      overrideCtaEn: 'Open Active Project',
      overrideCtaVi: 'Mở Dự án Đang chạy',
    };
  }

  if (state.activeProject) {
    const st = state.activeProject.stage;
    return {
      stepIndex: launchedCount >= 1 ? 5 : 3,
      totalSteps,
      titleKey:
        st === 'scope'
          ? 'step4Title'
          : st === 'ui_ux'
          ? 'step5Title'
          : st === 'development'
          ? 'step6Title'
          : st === 'testing_debug'
          ? 'step7Title'
          : 'step8Title',
      detailKey:
        st === 'scope'
          ? 'step4Detail'
          : st === 'ui_ux'
          ? 'step5Detail'
          : st === 'development'
          ? 'step6Detail'
          : st === 'testing_debug'
          ? 'step7Detail'
          : 'step8Detail',
      ctaKey:
        st === 'scope'
          ? 'step4Cta'
          : st === 'ui_ux'
          ? 'step5Cta'
          : st === 'development'
          ? 'step6Cta'
          : st === 'testing_debug'
          ? 'step7Cta'
          : 'step8Cta',
      targetWindow: 'development',
      targetDevView: 'project',
    };
  }

  // Stage B (start Product #1)
  if (launchedCount === 0) {
    return {
      stepIndex: 3,
      totalSteps,
      titleKey: 'step3Title',
      detailKey: 'step3Detail',
      ctaKey: 'step3Cta',
      targetWindow: 'development',
      targetDevView: 'ideas',
      demoOverrideId: 'first_product',
      overrideTitleEn: 'Create & launch your first Website or Mobile App',
      overrideTitleVi: 'Tạo & phát hành Website hoặc App Di động đầu tiên',
      overrideDetailEn:
        'Pick a Website or Mobile App concept, select an AI account and model, and start building Product #1.',
      overrideDetailVi:
        'Chọn ý tưởng Website hoặc App Di động, chọn tài khoản và mô hình AI để bắt đầu Sản phẩm #1.',
      overrideCtaEn: 'Open Product Ideas',
      overrideCtaVi: 'Mở Ý tưởng Sản phẩm',
    };
  }

  // Stage C — Early Business Growth after Product #1
  const totalUsers =
    (state.productRegistry ?? []).reduce((s, p) => s + (p.activeUsers ?? 0), 0) +
    (state.publishedProducts ?? []).reduce((s, p) => s + (p.activeUsers ?? 0), 0);
  const anyMarketing = (state.marketingCampaigns ?? []).length > 0;
  if (launchedCount === 1 && totalUsers === 0 && !anyMarketing) {
    return {
      stepIndex: 4,
      totalSteps,
      titleKey: 'step9Title',
      detailKey: 'step9Detail',
      ctaKey: 'step9Cta',
      targetWindow: 'products',
    };
  }

  // Stage D — Learning & Improvement (1+ curated Demo Academy lesson)
  const completedDemoLessons = DEMO_ALLOWED_LESSON_IDS.filter(
    (id) => state.academy?.lessonProgress?.[id]?.completedAtSimMs != null
  ).length;
  if (launchedCount === 1 && completedDemoLessons === 0 && state.completedCourseIds.length === 0) {
    return {
      stepIndex: 4,
      totalSteps,
      titleKey: 'step10Title',
      detailKey: 'step10Detail',
      ctaKey: 'step10Cta',
      targetWindow: 'academy',
      demoOverrideId: 'academy_lesson',
      overrideDetailEn:
        'Complete a curated Academy lesson to sharpen your Design, Technical, Product, Business, or AI skills before Product #2.',
      overrideDetailVi:
        'Hoàn thành 1 bài học tinh tuyển trong Học viện để nâng kỹ năng trước khi làm Sản phẩm #2.',
    };
  }

  // Stage E — Build & Launch Product #2
  return {
    stepIndex: 5,
    totalSteps,
    titleKey: 'step11Title',
    detailKey: 'step11Detail',
    ctaKey: 'step11Cta',
    targetWindow: 'development',
    targetDevView: 'ideas',
    demoOverrideId: 'second_product',
    overrideTitleEn: 'Build & launch your second Website or Mobile App',
    overrideTitleVi: 'Xây dựng & phát hành Website hoặc App Di động thứ hai',
    overrideDetailEn:
      'Apply what you learned from Product #1 to build and launch your second product and complete the Demo.',
    overrideDetailVi:
      'Áp dụng kinh nghiệm từ Sản phẩm #1 để xây dựng và ra mắt sản phẩm thứ hai, hoàn thành bản Demo.',
  };
}

export function getCurrentObjective(state: GameState): GuidedObjective {
  if (isDemoEdition()) {
    return getDemoObjective(state);
  }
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

  const hasCompletedMarketResearch =
    Boolean(state.economy?.objective3CompletedAtSimMs) ||
    (state.economy?.researchReports ?? []).some(
      (r) => validateResearchReportIntegrity(r, state.difficulty ?? 'normal').valid
    ) ||
    state.ideas.some((i) => i.researchLevel >= 1);
  if (
    !hasCompletedMarketResearch &&
    !state.activeProject &&
    state.studioProjects.length === 0 &&
    state.completedProjects.length === 0
  ) {
    return {
      stepIndex: 3,
      totalSteps,
      titleKey: 'step3Title',
      detailKey: 'step3Detail',
      ctaKey: 'step3Cta',
      targetWindow: 'development',
      targetDevView: 'studio_ideas',
      overrideTitleEn: 'Research Your Market',
      overrideTitleVi: 'Nghiên cứu thị trường mục tiêu',
      overrideDetailEn:
        'Select an Industry, Region, and Customer Segment, then finish a Market Research report before building.',
      overrideDetailVi:
        'Chọn Ngành, Khu vực và Phân khúc khách hàng, sau đó hoàn thành báo cáo Nghiên cứu thị trường.',
      overrideCtaEn: 'Open Market Research',
      overrideCtaVi: 'Mở Nghiên cứu thị trường',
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
