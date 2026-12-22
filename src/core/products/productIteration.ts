import type { SkillId, SkillState } from '../../types/game';
import {
  COMPETENCY_BY_ID,
  type CompetencyId,
  type PlayerAcademyState,
  type ProjectQualityBreakdown,
  evaluatePlayerCompetencies,
  evaluateUpgradeCompetencies,
  getLessonTitleById,
} from '../academy';
import type { ProductRecord, ProductVersionSnapshot } from './productRegistry';
import {
  type ComplaintTopicKey,
  type ExperienceDimensions,
  type UpgradeImprovementCategory,
  summarizeProductReviews,
} from './userReviews';

export interface ComplaintAcademyLink {
  topic: ComplaintTopicKey;
  competencyId: CompetencyId;
  lessonId: string;
  conceptId: string;
  track: SkillId;
  lessonTitleEn: string;
  lessonTitleVi: string;
  acquired: boolean;
  whyEn: string;
  whyVi: string;
}

export interface ProductImprovementOption {
  category: UpgradeImprovementCategory;
  recommendedScope: 'mvp' | 'standard';
  status: 'critical' | 'needs_work' | 'good';
  currentScoreLabel: string;
  titleEn: string;
  titleVi: string;
  benefitEn: string;
  benefitVi: string;
  requirementEn: string;
  requirementVi: string;
  whyItMattersEn: string;
  whyItMattersVi: string;
  unlocked: boolean;
  requiredLessonId?: string;
  requiredConceptId?: string;
  requiredLessonTitleEn?: string;
  requiredLessonTitleVi?: string;
  lessonCompleted: boolean;
  suggestedDescriptionEn: string;
  suggestedDescriptionVi: string;
  priorityScore: number;
}

export interface ProductIterationDiagnosis {
  productId: string;
  version: string;
  qualityScore: number;
  openIssuesCount: number;
  workingWellEn: string[];
  workingWellVi: string[];
  needsImprovementEn: string[];
  needsImprovementVi: string[];
  topCustomerIssueEn: string | null;
  topCustomerIssueVi: string | null;
  priorities: ProductImprovementOption[];
}

export interface MetricDelta {
  before: number;
  after: number;
  delta: number;
}

export interface NullableMetricDelta {
  before: number | null;
  after: number | null;
  delta: number | null;
}

export interface VersionReleaseComparison {
  productId: string;
  previousVersion: string;
  currentVersion: string;
  deliveredAtSimMs: number;
  overallQuality: MetricDelta;
  dimensions: {
    productClarity: MetricDelta;
    designUx: MetricDelta;
    technicalStability: MetricDelta;
    testingReliability: MetricDelta;
    aiExecution: MetricDelta;
  } | null;
  experience: {
    uiUx: MetricDelta;
    reliability: MetricDelta;
    performance: MetricDelta;
    completeness: MetricDelta;
  } | null;
  customerRating: NullableMetricDelta;
  retentionPct: MetricDelta;
  activeUsers: MetricDelta;
  dailyRevenueUsd: MetricDelta;
  openIssues: MetricDelta;
  developmentCostUsd: number;
  tokensUsed: number;
  improvementCategories: UpgradeImprovementCategory[];
  featureChanges: string[];
  bugFixes: string[];
  improvedItemsEn: string[];
  improvedItemsVi: string[];
  unchangedItemsEn: string[];
  unchangedItemsVi: string[];
  nextPriorityEn: string | null;
  nextPriorityVi: string | null;
}

export interface RedundantUpgradeCheckResult {
  redundant: boolean;
  reasonEn?: string;
  reasonVi?: string;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Maps a real customer review complaint topic strictly to an existing Demo-safe Academy lesson.
 */
export function mapComplaintToAcademyLesson(
  topic: ComplaintTopicKey,
  academy: PlayerAcademyState | undefined | null,
  skills?: Record<SkillId, SkillState>
): ComplaintAcademyLink {
  const snap = evaluatePlayerCompetencies(academy, skills);

  const pick = (
    primary: CompetencyId,
    advanced: CompetencyId | null,
    whyEn: string,
    whyVi: string
  ): ComplaintAcademyLink => {
    const chosenId =
      advanced && snap.byId[primary].acquired && !snap.byId[advanced].acquired
        ? advanced
        : primary;
    const def = COMPETENCY_BY_ID[chosenId];
    const titles = getLessonTitleById(def.lessonId);
    return {
      topic,
      competencyId: chosenId,
      lessonId: def.lessonId,
      conceptId: def.conceptId,
      track: def.track,
      lessonTitleEn: titles.en,
      lessonTitleVi: titles.vi,
      acquired: snap.byId[chosenId].acquired,
      whyEn,
      whyVi,
    };
  };

  switch (topic) {
    case 'mobile_navigation':
    case 'accessibility_contrast':
      return pick(
        'comp_design_foundations',
        'comp_ui_hierarchy',
        'Improves layout clarity, mobile hierarchy, and readable contrast.',
        'Cải thiện bố cục, điều hướng di động và độ tương phản dễ nhìn.'
      );
    case 'onboarding_clarity':
      return pick(
        'comp_design_foundations',
        'comp_prod_research',
        'Simplifies first-run usability so new customers understand the flow.',
        'Đơn giản hóa trải nghiệm ban đầu giúp khách mới dễ sử dụng.'
      );
    case 'slow_performance':
      return pick(
        'comp_tech_foundations',
        'comp_tech_web',
        'Strengthens runtime efficiency and reduces page/action lag.',
        'Tối ưu hiệu năng thực thi và giảm giật lag khi thao tác.'
      );
    case 'bugs_reliability':
      return pick(
        'comp_tech_foundations',
        'comp_tech_web',
        'Adds error guards and deeper QA verification to prevent regressions.',
        'Bổ sung kiểm soát lỗi biên và kiểm thử hồi quy sâu để ổn định hơn.'
      );
    case 'missing_features':
      return pick(
        'comp_prod_thinking',
        'comp_prod_research',
        'Helps scope and deliver high-value workflow features customers need.',
        'Giúp hoạch định và triển khai đúng tính năng cốt lõi khách hàng cần.'
      );
    case 'pricing_value':
      return pick(
        'comp_biz_monetization',
        null,
        'Aligns pricing structure and value communication with buyer expectations.',
        'Cân chỉnh mức giá và giá trị gói tương xứng kỳ vọng khách hàng.'
      );
    case 'content_clarity':
    default:
      return pick(
        'comp_biz_foundations',
        'comp_prod_research',
        'Clarifies product messaging, onboarding copy, and customer value.',
        'Làm rõ thông điệp sản phẩm, hướng dẫn và giá trị mang lại.'
      );
  }
}

/**
 * Returns the effective customer rating for daily business simulation.
 * Once the active version gathers >= 2 real reviews, blends active-version rating (70%)
 * with cumulative review history (30%) so shipping genuine improvements measurably
 * improves retention, organic discovery, and revenue without erasing past reviews.
 */
export function getEffectiveVersionReviewRating(product: ProductRecord): {
  rating: number | null;
  reviewCount: number;
  activeVersionRating: number | null;
  activeVersionReviewCount: number;
} {
  const revSummary = summarizeProductReviews(
    product.reviews,
    product.experienceDimensions
  );
  const activeVerEntry = revSummary.byVersion.find(
    (v) => v.versionNumber === product.version
  );
  const activeCount = activeVerEntry?.reviewCount ?? 0;
  const activeRating = activeVerEntry?.averageRating ?? null;

  if (
    activeRating !== null &&
    activeCount >= 2 &&
    revSummary.rawAverageRating !== null
  ) {
    const blended = round1(activeRating * 0.7 + revSummary.rawAverageRating * 0.3);
    return {
      rating: blended,
      reviewCount: revSummary.totalReviewCount,
      activeVersionRating: activeRating,
      activeVersionReviewCount: activeCount,
    };
  }

  return {
    rating: revSummary.rawAverageRating,
    reviewCount: revSummary.totalReviewCount,
    activeVersionRating: activeRating,
    activeVersionReviewCount: activeCount,
  };
}

/**
 * Concise, metric-backed diagnosis of a launched product answering:
 * 1) What is working well?
 * 2) What needs improvement?
 * 3) Which improvement choices & Academy lessons have the highest impact?
 */
export function diagnoseProductIteration(params: {
  product: ProductRecord;
  academy: PlayerAcademyState | undefined | null;
  skills?: Record<SkillId, SkillState>;
}): ProductIterationDiagnosis {
  const { product, academy, skills } = params;
  const revSummary = summarizeProductReviews(
    product.reviews,
    product.experienceDimensions
  );
  const qb = product.qualityBreakdown;
  const dims = product.experienceDimensions;
  const openBugs = product.knownIssues.filter((d) => !d.resolved).length;
  const topComplaint = revSummary.recurringComplaints[0] ?? null;

  const workingWellEn: string[] = [];
  const workingWellVi: string[] = [];
  const needsImprovementEn: string[] = [];
  const needsImprovementVi: string[] = [];

  const uiUxScore = round1((dims.userInterface + dims.navigation + dims.easeOfUse) / 3);
  const reliabilityScore = round1(dims.reliability);
  const performanceScore = round1(dims.performance);
  const completenessScore = round1((dims.featureCompleteness + dims.featureUsefulness) / 2);
  const valueScore = round1((dims.valueForMoney + dims.contentQuality) / 2);

  // Identify authentic strengths
  if ((qb?.designUx ?? 0) >= 78 || uiUxScore >= 3.8) {
    workingWellEn.push(`Clean UI/UX craft (${uiUxScore.toFixed(1)}/5)`);
    workingWellVi.push(`Trải nghiệm UI/UX tốt (${uiUxScore.toFixed(1)}/5)`);
  }
  if (openBugs === 0 && ((qb?.testingReliability ?? 0) >= 78 || reliabilityScore >= 3.8)) {
    workingWellEn.push(`Solid reliability (${reliabilityScore.toFixed(1)}/5, 0 open bugs)`);
    workingWellVi.push(`Độ ổn định tốt (${reliabilityScore.toFixed(1)}/5, 0 lỗi mở)`);
  }
  if ((qb?.technicalStability ?? 0) >= 78 || performanceScore >= 3.8) {
    workingWellEn.push(`Responsive performance (${performanceScore.toFixed(1)}/5)`);
    workingWellVi.push(`Hiệu năng mượt mà (${performanceScore.toFixed(1)}/5)`);
  }
  if ((qb?.productClarity ?? 0) >= 78 || completenessScore >= 3.8) {
    workingWellEn.push(`Useful core features (${completenessScore.toFixed(1)}/5)`);
    workingWellVi.push(`Tính năng cốt lõi hữu ích (${completenessScore.toFixed(1)}/5)`);
  }
  if (workingWellEn.length === 0) {
    const topDim = revSummary.positiveHighlights[0];
    workingWellEn.push(
      topDim
        ? `Functional starter build (strongest area: ${topDim.score.toFixed(1)}/5)`
        : 'Working baseline release shipped to customers'
    );
    workingWellVi.push(
      topDim
        ? `Phiên bản khởi đầu vận hành được (mạnh nhất: ${topDim.score.toFixed(1)}/5)`
        : 'Sản phẩm cơ bản đã vận hành và sẵn sàng nhận phản hồi'
    );
  }

  // Identify authentic weaknesses
  if (openBugs > 0) {
    needsImprovementEn.push(`${openBugs} unresolved issue(s) hurting reliability & retention`);
    needsImprovementVi.push(`${openBugs} lỗi chưa sửa đang kéo giảm độ ổn định và giữ chân`);
  }
  if ((qb?.designUx ?? 75) < 76 || uiUxScore < 3.4) {
    needsImprovementEn.push(`UI/UX usability needs polish (${uiUxScore.toFixed(1)}/5)`);
    needsImprovementVi.push(`Giao diện & trải nghiệm UI/UX cần cải thiện (${uiUxScore.toFixed(1)}/5)`);
  }
  if ((qb?.technicalStability ?? 75) < 76 || performanceScore < 3.4) {
    needsImprovementEn.push(`Performance & technical stability lag behind (${performanceScore.toFixed(1)}/5)`);
    needsImprovementVi.push(`Hiệu năng & kỹ thuật còn yếu (${performanceScore.toFixed(1)}/5)`);
  }
  if ((qb?.productClarity ?? 75) < 76 || completenessScore < 3.4) {
    needsImprovementEn.push(`Feature scope feels basic (${completenessScore.toFixed(1)}/5)`);
    needsImprovementVi.push(`Tính năng còn cơ bản, thiếu chiều sâu (${completenessScore.toFixed(1)}/5)`);
  }
  if (valueScore < 3.3) {
    needsImprovementEn.push(`Value perception & messaging (${valueScore.toFixed(1)}/5)`);
    needsImprovementVi.push(`Giá trị cảm nhận & thông điệp chưa thuyết phục (${valueScore.toFixed(1)}/5)`);
  }

  // Build compact, actionable improvement choices connected directly to real competencies
  const makeOption = (cfg: {
    category: UpgradeImprovementCategory;
    scope: 'mvp' | 'standard';
    dimVal: number;
    scoreLabel: string;
    titleEn: string;
    titleVi: string;
    benefitEn: string;
    benefitVi: string;
    whyEn: string;
    whyVi: string;
    descEn: string;
    descVi: string;
    boostPriority?: number;
  }): ProductImprovementOption => {
    const evalComp = evaluateUpgradeCompetencies(
      { categories: [cfg.category], scope: cfg.scope, qualityTarget: 80 },
      academy,
      skills
    );
    const firstMissing = evalComp.missing[0];
    const firstSat = evalComp.satisfiedCompetencies[0];
    const reqLessonId = firstMissing?.lessonId ?? firstSat?.lessonId;
    const reqConceptId = firstMissing?.conceptId ?? firstSat?.conceptId;
    const reqTitles = reqLessonId ? getLessonTitleById(reqLessonId) : null;

    const status: ProductImprovementOption['status'] =
      cfg.dimVal < 3.0 || (cfg.category === 'bug_fixes' && openBugs > 0)
        ? 'critical'
        : cfg.dimVal < 3.85
        ? 'needs_work'
        : 'good';

    return {
      category: cfg.category,
      recommendedScope: cfg.scope,
      status,
      currentScoreLabel: cfg.scoreLabel,
      titleEn: cfg.titleEn,
      titleVi: cfg.titleVi,
      benefitEn: cfg.benefitEn,
      benefitVi: cfg.benefitVi,
      requirementEn: firstMissing
        ? `Learn "${firstMissing.lessonTitleEn}" + AI resources`
        : reqTitles
        ? `Competency ready (${reqTitles.en}) + AI dev sprint`
        : 'Basic QA & AI development resources',
      requirementVi: firstMissing
        ? `Học "${firstMissing.lessonTitleVi}" + tài nguyên AI`
        : reqTitles
        ? `Đã đủ năng lực (${reqTitles.vi}) + chạy sprint AI`
        : 'Kiểm thử QA & tài nguyên AI cơ bản',
      whyItMattersEn: cfg.whyEn,
      whyItMattersVi: cfg.whyVi,
      unlocked: evalComp.ok,
      requiredLessonId: reqLessonId,
      requiredConceptId: reqConceptId,
      requiredLessonTitleEn: reqTitles?.en,
      requiredLessonTitleVi: reqTitles?.vi,
      lessonCompleted: evalComp.ok,
      suggestedDescriptionEn: cfg.descEn,
      suggestedDescriptionVi: cfg.descVi,
      priorityScore:
        (5 - cfg.dimVal) * 20 +
        (cfg.boostPriority ?? 0) +
        (status === 'critical' ? 25 : status === 'needs_work' ? 10 : 0),
    };
  };

  const options: ProductImprovementOption[] = [
    makeOption({
      category: 'ui_ux',
      scope: 'mvp',
      dimVal: uiUxScore,
      scoreLabel: `${uiUxScore.toFixed(1)}/5`,
      titleEn: 'UI/UX Refinement',
      titleVi: 'Cải thiện Giao diện & UX',
      benefitEn: 'Improves navigation, layout clarity, and first-run ease of use.',
      benefitVi: 'Cải thiện điều hướng, bố cục trực quan và trải nghiệm người mới.',
      whyEn: 'Clearer interfaces reduce user friction and usability complaints.',
      whyVi: 'Giao diện rõ ràng giúp giảm rào cản và phàn nàn khó dùng.',
      descEn: 'Refine navigation hierarchy, onboarding clarity, and visual polish based on user feedback',
      descVi: 'Cải thiện bố cục điều hướng, hướng dẫn ban đầu và tính thẩm mỹ theo phản hồi khách hàng',
      boostPriority:
        topComplaint?.suggestedCategory === 'ui_ux' ? 18 : 0,
    }),
    makeOption({
      category: 'bug_fixes',
      scope: 'mvp',
      dimVal: openBugs > 0 ? Math.min(reliabilityScore, 2.7) : reliabilityScore,
      scoreLabel: openBugs > 0 ? `${openBugs} bug(s)` : `${reliabilityScore.toFixed(1)}/5`,
      titleEn: 'Bug Fixes & Reliability',
      titleVi: 'Sửa lỗi & Độ ổn định',
      benefitEn: 'Resolves defects, strengthens QA stability, and reduces churn.',
      benefitVi: 'Xử lý triệt để lỗi mở, tăng độ ổn định QA và giảm rời bỏ.',
      whyEn: 'Unresolved bugs cap star ratings and directly hurt customer retention.',
      whyVi: 'Lỗi chưa sửa kéo trần điểm sao xuống và khiến khách rời bỏ nhanh hơn.',
      descEn:
        openBugs > 0
          ? `Fix unresolved issues: ${product.knownIssues.map((d) => d.title).join('; ')}`
          : 'Fix intermittent edge-case glitches and harden reliability',
      descVi:
        openBugs > 0
          ? `Sửa triệt để các lỗi mở: ${product.knownIssues.map((d) => d.title).join('; ')}`
          : 'Khắc phục lỗi biên phát sinh và tăng độ ổn định vận hành',
      boostPriority:
        openBugs > 0 ? 35 : topComplaint?.suggestedCategory === 'bug_fixes' ? 20 : -15,
    }),
    makeOption({
      category: 'performance',
      scope: 'mvp',
      dimVal: performanceScore,
      scoreLabel: `${performanceScore.toFixed(1)}/5`,
      titleEn: 'Performance Optimization',
      titleVi: 'Tối ưu Hiệu năng',
      benefitEn: 'Improves speed, responsiveness, and technical stability.',
      benefitVi: 'Tăng tốc phản hồi, giảm độ trễ và củng cố nền tảng kỹ thuật.',
      whyEn: 'Faster screens keep daily users engaged and cut lag complaints.',
      whyVi: 'Tốc độ tải nhanh giữ người dùng ở lại và giảm phàn nàn giật lag.',
      descEn: 'Optimize page load speed, caching, and runtime stability under active traffic',
      descVi: 'Tối ưu tốc độ tải trang, bộ nhớ đệm và độ mượt khi nhiều người dùng thao tác',
      boostPriority:
        topComplaint?.suggestedCategory === 'performance' ? 18 : 0,
    }),
    makeOption({
      category: 'new_features',
      scope: 'mvp',
      dimVal: completenessScore,
      scoreLabel: `${completenessScore.toFixed(1)}/5`,
      titleEn: 'Feature Expansion',
      titleVi: 'Mở rộng Tính năng',
      benefitEn: 'Strengthens feature completeness and everyday customer value.',
      benefitVi: 'Bổ sung tính năng cốt lõi và tăng giá trị sử dụng hằng ngày.',
      whyEn: 'Delivering requested workflows improves expectation fit and conversion.',
      whyVi: 'Bổ sung đúng tính năng khách cần giúp tăng mức độ hài lòng và chuyển đổi.',
      descEn: 'Expand core workflow capabilities requested by active customers',
      descVi: 'Mở rộng các tính năng cốt lõi đáp ứng nhu cầu thực tế của khách hàng',
      boostPriority:
        topComplaint?.suggestedCategory === 'new_features' ? 18 : 0,
    }),
    makeOption({
      category: 'content_business',
      scope: 'mvp',
      dimVal: valueScore,
      scoreLabel: `${valueScore.toFixed(1)}/5`,
      titleEn: 'Value & Messaging Polish',
      titleVi: 'Tối ưu Giá trị & Thông điệp',
      benefitEn: 'Clarifies onboarding copy, guides, and pricing value perception.',
      benefitVi: 'Làm rõ tài liệu hướng dẫn, thông điệp và mức giá tương xứng giá trị.',
      whyEn: 'Clear positioning helps visitors understand why the product is worth paying for.',
      whyVi: 'Thông điệp rõ ràng giúp người truy cập hiểu đúng giá trị và sẵn sàng trả phí.',
      descEn: 'Clarify onboarding copy, pricing value presentation, and user guides',
      descVi: 'Làm rõ nội dung hướng dẫn, bảng giá và thông điệp giá trị sản phẩm',
      boostPriority:
        topComplaint?.suggestedCategory === 'content_business' ? 18 : -5,
    }),
  ].sort((a, b) => b.priorityScore - a.priorityScore);

  return {
    productId: product.productId,
    version: product.version,
    qualityScore: product.technicalQualityScore ?? product.qualityScore,
    openIssuesCount: openBugs,
    workingWellEn: workingWellEn.slice(0, 3),
    workingWellVi: workingWellVi.slice(0, 3),
    needsImprovementEn: needsImprovementEn.slice(0, 3),
    needsImprovementVi: needsImprovementVi.slice(0, 3),
    topCustomerIssueEn: topComplaint
      ? `${topComplaint.titleEn} (${topComplaint.count}x)`
      : null,
    topCustomerIssueVi: topComplaint
      ? `${topComplaint.titleVi} (${topComplaint.count}x)`
      : null,
    priorities: options.slice(0, 4),
  };
}

function makeDelta(before: number, after: number, digits = 0): MetricDelta {
  const factor = Math.pow(10, digits);
  const b = Math.round(before * factor) / factor;
  const a = Math.round(after * factor) / factor;
  return {
    before: b,
    after: a,
    delta: Math.round((a - b) * factor) / factor,
  };
}

function summarizeExperienceFour(dims: ExperienceDimensions) {
  return {
    uiUx: round1((dims.userInterface + dims.navigation + dims.easeOfUse) / 3),
    reliability: round1(dims.reliability),
    performance: round1(dims.performance),
    completeness: round1((dims.featureCompleteness + dims.featureUsefulness) / 2),
  };
}

/**
 * Computes a grounded Before vs After release comparison between two consecutive
 * versions of a product strictly from persisted snapshots & simulated reviews/metrics.
 */
export function buildVersionReleaseComparison(
  product: ProductRecord,
  academy?: PlayerAcademyState | null,
  skills?: Record<SkillId, SkillState>,
  targetVersionId?: string
): VersionReleaseComparison | null {
  const versions = product.versions ?? [];
  if (versions.length < 2) return null;

  const targetIdx = targetVersionId
    ? versions.findIndex((v) => v.versionId === targetVersionId || v.version === targetVersionId)
    : versions.length - 1;
  const curIdx = targetIdx >= 1 ? targetIdx : versions.length - 1;
  const curSnap: ProductVersionSnapshot = versions[curIdx];
  const prevSnap: ProductVersionSnapshot = versions[curIdx - 1];

  const isLatestActive = curIdx === versions.length - 1;
  const revSummary = summarizeProductReviews(
    product.reviews,
    product.experienceDimensions
  );

  const prevVerReview = revSummary.byVersion.find(
    (v) => v.versionNumber === prevSnap.version
  );
  const curVerReview = revSummary.byVersion.find(
    (v) => v.versionNumber === curSnap.version
  );

  const beforeRating =
    prevVerReview?.averageRating ??
    curSnap.preUpgradeSnapshot?.publicUserRating ??
    prevSnap.businessSnapshot?.publicUserRating ??
    null;
  const afterRating =
    curVerReview?.averageRating ??
    (isLatestActive ? revSummary.rawAverageRating : curSnap.businessSnapshot?.publicUserRating ?? null);

  const beforeRetention =
    (curSnap.preUpgradeSnapshot?.retentionRate ??
      prevSnap.businessSnapshot?.retentionRate ??
      product.businessMetrics?.retentionRate ??
      0.7) * 100;
  const afterRetention =
    (isLatestActive
      ? product.businessMetrics?.retentionRate ??
        curSnap.businessSnapshot?.retentionRate ??
        beforeRetention / 100
      : curSnap.businessSnapshot?.retentionRate ?? beforeRetention / 100) * 100;

  const beforeUsers =
    curSnap.preUpgradeSnapshot?.activeUsers ??
    prevSnap.businessSnapshot?.activeUsers ??
    0;
  const afterUsers = isLatestActive
    ? product.businessMetrics?.activeUsers ?? curSnap.businessSnapshot?.activeUsers ?? beforeUsers
    : curSnap.businessSnapshot?.activeUsers ?? beforeUsers;

  const beforeRev =
    curSnap.preUpgradeSnapshot?.dailyRevenue ??
    prevSnap.businessSnapshot?.dailyRevenue ??
    0;
  const afterRev = isLatestActive
    ? product.businessMetrics?.dailyRevenue ?? curSnap.businessSnapshot?.dailyRevenue ?? beforeRev
    : curSnap.businessSnapshot?.dailyRevenue ?? beforeRev;

  const beforeQb: ProjectQualityBreakdown | undefined =
    curSnap.preUpgradeSnapshot?.qualityBreakdown ?? prevSnap.qualityBreakdown;
  const afterQb: ProjectQualityBreakdown | undefined =
    curSnap.qualityBreakdown ?? (isLatestActive ? product.qualityBreakdown : undefined);

  const dimensions =
    beforeQb && afterQb
      ? {
          productClarity: makeDelta(beforeQb.productClarity, afterQb.productClarity, 0),
          designUx: makeDelta(beforeQb.designUx, afterQb.designUx, 0),
          technicalStability: makeDelta(beforeQb.technicalStability, afterQb.technicalStability, 0),
          testingReliability: makeDelta(beforeQb.testingReliability, afterQb.testingReliability, 0),
          aiExecution: makeDelta(beforeQb.aiExecution, afterQb.aiExecution, 0),
        }
      : null;

  const beforeExp =
    curSnap.preUpgradeSnapshot?.experienceDimensions ?? prevSnap.experienceDimensions;
  const afterExp =
    curSnap.experienceDimensions ?? (isLatestActive ? product.experienceDimensions : undefined);

  const experience =
    beforeExp && afterExp
      ? (() => {
          const b = summarizeExperienceFour(beforeExp);
          const a = summarizeExperienceFour(afterExp);
          return {
            uiUx: makeDelta(b.uiUx, a.uiUx, 1),
            reliability: makeDelta(b.reliability, a.reliability, 1),
            performance: makeDelta(b.performance, a.performance, 1),
            completeness: makeDelta(b.completeness, a.completeness, 1),
          };
        })()
      : null;

  const overallQuality = makeDelta(
    curSnap.preUpgradeSnapshot?.qualityScore ?? prevSnap.qualityScore,
    curSnap.qualityScore,
    0
  );
  const openIssues = makeDelta(
    curSnap.preUpgradeSnapshot?.knownIssuesCount ?? (prevSnap.knownIssues?.length ?? 0),
    curSnap.knownIssues?.length ?? 0,
    0
  );
  const retentionPct = makeDelta(beforeRetention, afterRetention, 0);
  const activeUsers = makeDelta(beforeUsers, afterUsers, 0);
  const dailyRevenueUsd = makeDelta(beforeRev, afterRev, 2);
  const customerRating: NullableMetricDelta = {
    before: beforeRating !== null ? round1(beforeRating) : null,
    after: afterRating !== null ? round1(afterRating) : null,
    delta:
      beforeRating !== null && afterRating !== null
        ? round1(afterRating - beforeRating)
        : null,
  };

  const improvedItemsEn: string[] = [];
  const improvedItemsVi: string[] = [];
  const unchangedItemsEn: string[] = [];
  const unchangedItemsVi: string[] = [];

  if (overallQuality.delta > 0) {
    improvedItemsEn.push(`Overall quality +${overallQuality.delta}`);
    improvedItemsVi.push(`Chất lượng tổng +${overallQuality.delta}`);
  } else {
    unchangedItemsEn.push('Overall quality held steady');
    unchangedItemsVi.push('Chất lượng tổng chưa tăng thêm');
  }

  if (experience) {
    if (experience.uiUx.delta > 0.05) {
      improvedItemsEn.push(`UI/UX +${experience.uiUx.delta.toFixed(1)}`);
      improvedItemsVi.push(`UI/UX +${experience.uiUx.delta.toFixed(1)}`);
    } else if (experience.uiUx.after < 3.8) {
      unchangedItemsEn.push(`UI/UX (${experience.uiUx.after.toFixed(1)}/5)`);
      unchangedItemsVi.push(`UI/UX (${experience.uiUx.after.toFixed(1)}/5)`);
    }
    if (experience.reliability.delta > 0.05) {
      improvedItemsEn.push(`Reliability +${experience.reliability.delta.toFixed(1)}`);
      improvedItemsVi.push(`Độ ổn định +${experience.reliability.delta.toFixed(1)}`);
    } else if (experience.reliability.after < 3.8) {
      unchangedItemsEn.push(`Reliability (${experience.reliability.after.toFixed(1)}/5)`);
      unchangedItemsVi.push(`Độ ổn định (${experience.reliability.after.toFixed(1)}/5)`);
    }
    if (experience.performance.delta > 0.05) {
      improvedItemsEn.push(`Performance +${experience.performance.delta.toFixed(1)}`);
      improvedItemsVi.push(`Hiệu năng +${experience.performance.delta.toFixed(1)}`);
    } else if (experience.performance.after < 3.8) {
      unchangedItemsEn.push(`Performance (${experience.performance.after.toFixed(1)}/5)`);
      unchangedItemsVi.push(`Hiệu năng (${experience.performance.after.toFixed(1)}/5)`);
    }
    if (experience.completeness.delta > 0.05) {
      improvedItemsEn.push(`Features +${experience.completeness.delta.toFixed(1)}`);
      improvedItemsVi.push(`Tính năng +${experience.completeness.delta.toFixed(1)}`);
    } else if (experience.completeness.after < 3.8) {
      unchangedItemsEn.push(`Feature depth (${experience.completeness.after.toFixed(1)}/5)`);
      unchangedItemsVi.push(`Độ đầy đủ tính năng (${experience.completeness.after.toFixed(1)}/5)`);
    }
  }

  if (openIssues.delta < 0) {
    improvedItemsEn.push(`Resolved ${Math.abs(openIssues.delta)} open issue(s)`);
    improvedItemsVi.push(`Đã xử lý ${Math.abs(openIssues.delta)} lỗi mở`);
  }
  if (retentionPct.delta > 0) {
    improvedItemsEn.push(`Retention +${retentionPct.delta}%`);
    improvedItemsVi.push(`Giữ chân khách +${retentionPct.delta}%`);
  }
  if (customerRating.delta !== null && customerRating.delta > 0) {
    improvedItemsEn.push(`Customer rating +${customerRating.delta.toFixed(1)}★`);
    improvedItemsVi.push(`Đánh giá khách +${customerRating.delta.toFixed(1)}★`);
  }

  const diag = diagnoseProductIteration({ product, academy, skills });
  const nextPrio = diag.priorities[0] ?? null;

  return {
    productId: product.productId,
    previousVersion: prevSnap.version,
    currentVersion: curSnap.version,
    deliveredAtSimMs: curSnap.deliveredAtSimMs,
    overallQuality,
    dimensions,
    experience,
    customerRating,
    retentionPct,
    activeUsers,
    dailyRevenueUsd,
    openIssues,
    developmentCostUsd: round2(curSnap.totalEstimatedCost),
    tokensUsed: curSnap.totalTokenUsage,
    improvementCategories: curSnap.improvementCategories ?? [],
    featureChanges: curSnap.featureChanges ?? [],
    bugFixes: curSnap.bugFixes ?? [],
    improvedItemsEn: improvedItemsEn.slice(0, 4),
    improvedItemsVi: improvedItemsVi.slice(0, 4),
    unchangedItemsEn: unchangedItemsEn.slice(0, 3),
    unchangedItemsVi: unchangedItemsVi.slice(0, 3),
    nextPriorityEn: nextPrio ? `${nextPrio.titleEn} (${nextPrio.requirementEn})` : null,
    nextPriorityVi: nextPrio ? `${nextPrio.titleVi} (${nextPrio.requirementVi})` : null,
  };
}

/**
 * Anti-exploit guard preventing empty/identical consecutive upgrades that farm
 * version bumps, XP, retention, or revenue without real changes or new skills.
 */
export function evaluateRedundantUpgradeGuard(params: {
  product: ProductRecord;
  improvementCategories: UpgradeImprovementCategory[];
  scope: 'mvp' | 'standard' | 'ambitious';
  newFeaturesToAdd?: string[];
  academy: PlayerAcademyState | undefined | null;
  skills?: Record<SkillId, SkillState>;
}): RedundantUpgradeCheckResult {
  const { product, improvementCategories, scope, newFeaturesToAdd, academy, skills } = params;
  const openBugs = (product.knownIssues ?? []).filter((d) => !d.resolved).length;
  const addedFeatures = (newFeaturesToAdd ?? []).filter(
    (f) => f.trim().length > 0 && !(product.featureSummary ?? []).includes(f.trim())
  );

  // If there are real open bugs or genuinely new features requested, never block as redundant
  if (openBugs > 0 || addedFeatures.length > 0) {
    return { redundant: false };
  }

  const revSummary = summarizeProductReviews(product.reviews, product.experienceDimensions);
  const hasBugComplaints = revSummary.recurringComplaints.some(
    (c) => c.topic === 'bugs_reliability' && c.count > 0
  );

  const versions = product.versions ?? [];
  const latestSnap = versions[versions.length - 1];
  const sortedCats = [...improvementCategories].sort().join(',');

  // Case 1: Bug-fix-only MVP patch when 0 open bugs & 0 bug complaints & previous version was already a bug-fix patch
  if (
    sortedCats === 'bug_fixes' &&
    scope === 'mvp' &&
    !hasBugComplaints &&
    latestSnap?.sourceUpgradeProjectId
  ) {
    const prevCats = [...(latestSnap.improvementCategories ?? [])].sort().join(',');
    if (prevCats === 'bug_fixes') {
      return {
        redundant: true,
        reasonEn:
          'No unresolved bugs or reliability complaints remain since the last Bug-Fix patch. Choose a different improvement area or learn an Academy skill to unlock deeper upgrades.',
        reasonVi:
          'Không còn lỗi mở hoặc phàn nàn độ ổn định nào kể từ bản vá gần nhất. Hãy chọn hạng mục cải tiến khác hoặc học thêm bài học Học viện để nâng cấp sâu hơn.',
      };
    }
  }

  // Case 2: Identical consecutive upgrade categories & scope with zero new competencies learned since last upgrade
  if (latestSnap?.sourceUpgradeProjectId && latestSnap.improvementCategories?.length) {
    const prevCats = [...latestSnap.improvementCategories].sort().join(',');
    const curCompSnap = evaluatePlayerCompetencies(academy, skills);
    const prevApplied = new Set(latestSnap.appliedCompetencies ?? []);
    const newlyAcquired = curCompSnap.acquiredIds.filter((id) => !prevApplied.has(id));

    if (
      prevCats === sortedCats &&
      newlyAcquired.length === 0 &&
      scope === 'mvp'
    ) {
      return {
        redundant: true,
        reasonEn:
          'This exact scoped improvement was just shipped with your current skills. Complete a new Academy lesson, add new features, or pick a different improvement priority.',
        reasonVi:
          'Bản cải tiến cùng hạng mục này vừa được phát hành với năng lực hiện tại. Hãy hoàn thành bài học mới tại Học viện, thêm tính năng mới hoặc chọn hạng mục khác.',
      };
    }
  }

  return { redundant: false };
}
