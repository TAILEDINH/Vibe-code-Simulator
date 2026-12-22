import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import type { ProjectQualityBreakdown } from '../academy/competencySystem';
import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import type { ProjectDefect } from '../projects/tokenEconomy';
import type { ProductMonetizationModel } from './businessEconomy';

export type ExperienceDimensionKey =
  | 'easeOfUse'
  | 'userInterface'
  | 'navigation'
  | 'performance'
  | 'reliability'
  | 'featureUsefulness'
  | 'featureCompleteness'
  | 'accessibility'
  | 'contentQuality'
  | 'valueForMoney'
  | 'customerSupport'
  | 'expectationFit';

export type ExperienceDimensions = Record<ExperienceDimensionKey, number>;

export type ReviewAcquisitionSource =
  | 'organic'
  | 'seo'
  | 'social'
  | 'content'
  | 'ads'
  | 'outreach'
  | 'email'
  | 'community'
  | 'referral';

export type ReviewerSegment =
  | 'first_time_visitor'
  | 'power_user'
  | 'mobile_user'
  | 'business_buyer'
  | 'niche_enthusiast';

export type UpgradeImprovementCategory =
  | 'bug_fixes'
  | 'new_features'
  | 'ui_ux'
  | 'performance'
  | 'security_reliability'
  | 'content_business'
  | 'refactoring';

export type ComplaintTopicKey =
  | 'mobile_navigation'
  | 'onboarding_clarity'
  | 'slow_performance'
  | 'bugs_reliability'
  | 'pricing_value'
  | 'missing_features'
  | 'accessibility_contrast'
  | 'content_clarity';

export interface UserReview {
  reviewId: string;
  productId: string;
  productVersionId: string;
  versionNumber: string;
  reviewerName: string;
  reviewerSegment: ReviewerSegment;
  rating: number; // 1..5 integer star rating
  reviewTitle: string;
  reviewText: string;
  experienceDimensions: ExperienceDimensions;
  acquisitionSource: ReviewAcquisitionSource;
  complaintTopic?: ComplaintTopicKey | null;
  praiseTopic?: ExperienceDimensionKey | null;
  createdAt: number;
  updatedAt?: number;
}

export interface RecurringComplaintSummary {
  topic: ComplaintTopicKey;
  count: number;
  titleEn: string;
  titleVi: string;
  suggestedCategory: UpgradeImprovementCategory;
  suggestedDescriptionEn: string;
  suggestedDescriptionVi: string;
}

export interface ProductReviewSummary {
  totalReviewCount: number;
  rawAverageRating: number | null;
  bayesianRating: number | null;
  confidenceLevel: 'none' | 'low_sample' | 'moderate' | 'high';
  isLowSample: boolean;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  dimensionAverages: ExperienceDimensions;
  byVersion: Array<{
    versionNumber: string;
    reviewCount: number;
    averageRating: number;
  }>;
  recurringComplaints: RecurringComplaintSummary[];
  positiveHighlights: Array<{ key: ExperienceDimensionKey; score: number }>;
  negativeHighlights: Array<{ key: ExperienceDimensionKey; score: number }>;
}

const ALL_DIM_KEYS: ExperienceDimensionKey[] = [
  'easeOfUse',
  'userInterface',
  'navigation',
  'performance',
  'reliability',
  'featureUsefulness',
  'featureCompleteness',
  'accessibility',
  'contentQuality',
  'valueForMoney',
  'customerSupport',
  'expectationFit',
];

const CATEGORY_DIM_WEIGHTS: Record<
  StudioIdeaCategory,
  Partial<Record<ExperienceDimensionKey, number>>
> = {
  website: {
    navigation: 1.5,
    userInterface: 1.4,
    performance: 1.3,
    contentQuality: 1.3,
    easeOfUse: 1.3,
  },
  content_system: {
    contentQuality: 1.6,
    navigation: 1.3,
    easeOfUse: 1.3,
    expectationFit: 1.2,
  },
  automation_tool: {
    featureUsefulness: 1.6,
    reliability: 1.5,
    easeOfUse: 1.3,
    valueForMoney: 1.3,
  },
  data_analysis: {
    navigation: 1.5,
    reliability: 1.5,
    featureUsefulness: 1.4,
    performance: 1.3,
    contentQuality: 1.2,
  },
  research_product: {
    contentQuality: 1.6,
    featureCompleteness: 1.4,
    reliability: 1.3,
    expectationFit: 1.3,
  },
  mobile_app: {
    userInterface: 1.5,
    navigation: 1.5,
    performance: 1.4,
    accessibility: 1.3,
    easeOfUse: 1.4,
  },
  game: {
    userInterface: 1.5,
    performance: 1.5,
    easeOfUse: 1.3,
    expectationFit: 1.4,
  },
  marketing_campaign: {
    contentQuality: 1.5,
    featureUsefulness: 1.5,
    valueForMoney: 1.4,
    customerSupport: 1.3,
  },
  desktop_software: {
    reliability: 1.5,
    performance: 1.4,
    featureUsefulness: 1.4,
    easeOfUse: 1.3,
  },
  digital_product: {
    contentQuality: 1.6,
    valueForMoney: 1.4,
    expectationFit: 1.3,
    easeOfUse: 1.2,
  },
};

function clampScore(v: number, min = 1, max = 5): number {
  return Math.round(Math.max(min, Math.min(max, v)) * 100) / 100;
}

function deterministicFloat(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Builds the product's latent real-world Customer Experience profile.
 * Intentionally decouples from internal AI technical qualityScore so:
 * - High technical quality + poor UX/navigation/pricing/onboarding yields lower UX scores
 * - Imperfect technical score + strong niche usefulness/ease-of-use can still delight target users
 */
export function buildInitialExperienceDimensions(params: {
  category: StudioIdeaCategory;
  qualityScore: number;
  knownIssues: ProjectDefect[];
  designSkillLevel?: number;
  productSkillLevel?: number;
  monetizationModel?: ProductMonetizationModel;
  pricingUsd?: number;
  scope?: 'mvp' | 'standard' | 'ambitious';
  qualityBreakdown?: ProjectQualityBreakdown;
  seed?: number;
}): ExperienceDimensions {
  const designLvl = params.designSkillLevel ?? 5;
  const prodLvl = params.productSkillLevel ?? 5;
  const techNorm = Math.max(0, Math.min(1, (params.qualityScore - 40) / 60)); // 0..1
  const seed = params.seed ?? Math.round(params.qualityScore * 31);

  const unresolved = params.knownIssues.filter((d) => !d.resolved);
  const hasResponsiveBug = unresolved.some((d) => d.category === 'responsive');
  const hasLogicBug = unresolved.some(
    (d) => d.category === 'logic' || d.category === 'functional'
  );
  const hasA11yBug = unresolved.some((d) => d.category === 'accessibility');
  const hasSecBug = unresolved.some((d) => d.category === 'security');

  // Pricing friction penalty when price feels steep vs model
  const price = params.pricingUsd ?? 0;
  const pricingPenalty =
    params.monetizationModel === 'none' || params.monetizationModel === 'advertising'
      ? -0.15
      : params.monetizationModel === 'subscription' && price > 18
      ? 0.85
      : params.monetizationModel === 'saas' && price > 39
      ? 0.9
      : params.monetizationModel === 'one_time' && price > 45
      ? 0.75
      : 0.1;

  if (params.qualityBreakdown) {
    const qb = params.qualityBreakdown;
    const dimToStar = (score: number) =>
      1.65 + Math.max(0, Math.min(1, (score - 45) / 50)) * 3.35;
    const microJitter = (offset: number) =>
      (deterministicFloat(seed + offset) - 0.5) * 0.22;
    const cap = Math.min(5, qb.maxExpectedStars + 0.12);
    const bounded = (v: number) => clampScore(Math.min(cap, v), 1, 5);
    const scopeDelta =
      params.scope === 'ambitious' ? 0.2 : params.scope === 'standard' ? 0.08 : -0.12;

    return {
      easeOfUse: bounded(
        dimToStar(qb.designUx * 0.7 + qb.productClarity * 0.3) -
          (hasResponsiveBug ? 0.45 : 0) +
          microJitter(1)
      ),
      userInterface: bounded(
        dimToStar(qb.designUx) - (hasResponsiveBug ? 0.5 : 0) + microJitter(2)
      ),
      navigation: bounded(
        dimToStar(qb.designUx * 0.75 + qb.productClarity * 0.25) -
          (hasResponsiveBug ? 0.65 : 0) +
          microJitter(3)
      ),
      performance: bounded(
        dimToStar(qb.technicalStability * 0.75 + qb.aiExecution * 0.25) -
          (hasLogicBug ? 0.4 : 0) +
          microJitter(4)
      ),
      reliability: bounded(
        dimToStar(qb.testingReliability * 0.6 + qb.technicalStability * 0.4) -
          unresolved.length * 0.42 -
          (hasLogicBug ? 0.4 : 0) -
          (hasSecBug ? 0.45 : 0) +
          microJitter(5)
      ),
      featureUsefulness: bounded(
        dimToStar(qb.productClarity * 0.75 + qb.aiExecution * 0.25) + microJitter(6)
      ),
      featureCompleteness: bounded(
        dimToStar(qb.productClarity * 0.7 + qb.technicalStability * 0.3) +
          scopeDelta +
          microJitter(7)
      ),
      accessibility: bounded(
        dimToStar(qb.designUx * 0.8 + qb.testingReliability * 0.2) -
          (hasA11yBug ? 0.85 : 0) -
          (hasResponsiveBug ? 0.3 : 0) +
          microJitter(8)
      ),
      contentQuality: bounded(
        dimToStar(qb.productClarity * 0.6 + qb.designUx * 0.4) + microJitter(9)
      ),
      valueForMoney: bounded(
        dimToStar(qb.overallScore) - pricingPenalty * 0.75 + microJitter(10)
      ),
      customerSupport: bounded(
        dimToStar(qb.overallScore * 0.7 + qb.productClarity * 0.3) + microJitter(11)
      ),
      expectationFit: bounded(
        dimToStar(qb.productClarity * 0.55 + qb.overallScore * 0.45) -
          pricingPenalty * 0.35 +
          microJitter(12)
      ),
    };
  }

  // Legacy / Full-Game non-grounded curve preserved intact
  const uxFactor = Math.min(1.15, 0.52 + designLvl * 0.022);
  const productFitFactor = Math.min(1.15, 0.55 + prodLvl * 0.022);
  const scopeCompleteness =
    params.scope === 'ambitious' ? 0.85 : params.scope === 'standard' ? 0.55 : 0.15;
  const legacyPricingPenalty =
    params.monetizationModel === 'none' || params.monetizationModel === 'advertising'
      ? -0.25
      : pricingPenalty;

  const jitter = (offset: number) => (deterministicFloat(seed + offset) - 0.5) * 0.45;

  return {
    easeOfUse: clampScore(2.4 + uxFactor * 1.45 - (hasResponsiveBug ? 0.55 : 0) + jitter(1)),
    userInterface: clampScore(2.3 + uxFactor * 1.65 - (hasResponsiveBug ? 0.65 : 0) + jitter(2)),
    navigation: clampScore(
      2.2 + uxFactor * 1.45 + productFitFactor * 0.35 - (hasResponsiveBug ? 0.8 : 0) + jitter(3)
    ),
    performance: clampScore(2.6 + techNorm * 1.85 - (hasLogicBug ? 0.45 : 0) + jitter(4)),
    reliability: clampScore(
      2.7 + techNorm * 1.9 - unresolved.length * 0.45 - (hasLogicBug ? 0.55 : 0) - (hasSecBug ? 0.5 : 0) + jitter(5)
    ),
    featureUsefulness: clampScore(2.5 + productFitFactor * 1.85 + techNorm * 0.35 + jitter(6)),
    featureCompleteness: clampScore(2.4 + scopeCompleteness + productFitFactor * 1.15 + jitter(7)),
    accessibility: clampScore(
      2.3 + uxFactor * 1.3 - (hasA11yBug ? 0.95 : 0) - (hasResponsiveBug ? 0.4 : 0) + jitter(8)
    ),
    contentQuality: clampScore(2.5 + productFitFactor * 1.45 + techNorm * 0.5 + jitter(9)),
    valueForMoney: clampScore(
      3.1 + productFitFactor * 1.15 - legacyPricingPenalty + (scopeCompleteness > 0.4 ? 0.3 : 0) + jitter(10)
    ),
    customerSupport: clampScore(2.8 + prodLvl * 0.03 + jitter(11)),
    expectationFit: clampScore(
      2.4 + productFitFactor * 1.55 - legacyPricingPenalty * 0.4 + (techNorm >= 0.7 ? 0.3 : 0) + jitter(12)
    ),
  };
}

/**
 * Applies targeted upgrade improvements onto an existing product's experience dimensions.
 */
export function applyUpgradeEffectToExperienceDimensions(
  current: ExperienceDimensions,
  categories: UpgradeImprovementCategory[],
  bugsResolvedCount: number,
  descriptionText: string,
  newQualityScore: number,
  groundedTarget?: ExperienceDimensions
): ExperienceDimensions {
  if (groundedTarget) {
    const targeted = new Set<ExperienceDimensionKey>();
    if (categories.includes('bug_fixes') || bugsResolvedCount > 0) {
      targeted.add('reliability');
      targeted.add('expectationFit');
      targeted.add('performance');
    }
    if (categories.includes('ui_ux')) {
      targeted.add('userInterface');
      targeted.add('navigation');
      targeted.add('easeOfUse');
      targeted.add('accessibility');
    }
    if (categories.includes('new_features')) {
      targeted.add('featureCompleteness');
      targeted.add('featureUsefulness');
      targeted.add('valueForMoney');
    }
    if (categories.includes('performance')) {
      targeted.add('performance');
      targeted.add('easeOfUse');
    }
    if (categories.includes('security_reliability')) {
      targeted.add('reliability');
      targeted.add('customerSupport');
    }
    if (categories.includes('content_business')) {
      targeted.add('contentQuality');
      targeted.add('valueForMoney');
      targeted.add('expectationFit');
    }
    if (categories.includes('refactoring')) {
      targeted.add('reliability');
      targeted.add('performance');
    }

    const next = { ...current };
    for (const key of ALL_DIM_KEYS) {
      const targetVal = groundedTarget[key];
      if (targeted.has(key)) {
        // Targeted improvements raise dimensions up to the competency-grounded ceiling
        const lifted = Math.max(current[key], current[key] * 0.15 + targetVal * 0.85);
        next[key] = clampScore(Math.min(targetVal + 0.08, lifted));
      } else {
        // Untargeted dimensions gently converge without inflating past the grounded ceiling
        const blended = current[key] * 0.5 + targetVal * 0.5;
        next[key] = clampScore(Math.min(targetVal + 0.1, Math.max(current[key], blended)));
      }
    }
    return next;
  }

  const next = { ...current };
  const lowerDesc = descriptionText.toLowerCase();
  const boost = (key: ExperienceDimensionKey, delta: number) => {
    next[key] = clampScore(next[key] + delta);
  };

  if (categories.includes('bug_fixes') || bugsResolvedCount > 0) {
    const fixGain = Math.min(1.2, 0.45 + bugsResolvedCount * 0.25);
    boost('reliability', fixGain);
    boost('expectationFit', 0.35);
    boost('performance', 0.25);
  }
  if (categories.includes('ui_ux')) {
    boost('userInterface', 0.75);
    boost('navigation', lowerDesc.includes('mobile') || lowerDesc.includes('nav') || lowerDesc.includes('menu') ? 1.15 : 0.8);
    boost('easeOfUse', 0.85);
    boost('accessibility', 0.65);
  }
  if (categories.includes('new_features')) {
    boost('featureCompleteness', 0.95);
    boost('featureUsefulness', 0.65);
    boost('valueForMoney', 0.45);
  }
  if (categories.includes('performance')) {
    boost('performance', 1.1);
    boost('easeOfUse', 0.35);
  }
  if (categories.includes('security_reliability')) {
    boost('reliability', 0.95);
    boost('customerSupport', 0.35);
  }
  if (categories.includes('content_business')) {
    boost('contentQuality', 0.9);
    boost('valueForMoney', 0.7);
    boost('expectationFit', 0.65);
  }
  if (categories.includes('refactoring')) {
    boost('reliability', 0.55);
    boost('performance', 0.45);
  }

  // Slight alignment with technical stability gain without forcing 1:1 parity
  if (newQualityScore >= 90) {
    boost('reliability', 0.15);
  }
  return next;
}

const COMPLAINT_META: Record<
  ComplaintTopicKey,
  {
    titleEn: string;
    titleVi: string;
    category: UpgradeImprovementCategory;
    upgradeEn: string;
    upgradeVi: string;
    reviewLineEn: string;
    reviewLineVi: string;
  }
> = {
  mobile_navigation: {
    titleEn: 'Navigation & mobile menu layout',
    titleVi: 'Điều hướng & menu mobile khó dùng',
    category: 'ui_ux',
    upgradeEn: 'Improve mobile navigation and sidebar hierarchy for smaller screens',
    upgradeVi: 'Cải thiện thanh điều hướng & bố cục menu trên màn hình nhỏ',
    reviewLineEn: 'the navigation and mobile layout feel cramped when switching views.',
    reviewLineVi: 'menu điều hướng và giao diện trên màn hình nhỏ khá khó bấm.',
  },
  onboarding_clarity: {
    titleEn: 'Confusing onboarding & first-run flow',
    titleVi: 'Luồng hướng dẫn người mới khó hiểu',
    category: 'ui_ux',
    upgradeEn: 'Simplify onboarding flow and clarify primary call-to-action',
    upgradeVi: 'Đơn giản hóa luồng hướng dẫn ban đầu và làm rõ thao tác chính',
    reviewLineEn: 'getting started took guesswork because the onboarding flow is unclear.',
    reviewLineVi: 'lần đầu sử dụng hơi lúng túng vì chưa có hướng dẫn rõ ràng.',
  },
  slow_performance: {
    titleEn: 'Slow page load & lag under usage',
    titleVi: 'Tải chậm & giật lag khi thao tác',
    category: 'performance',
    upgradeEn: 'Optimize asset bundle, query caching, and rendering performance',
    upgradeVi: 'Tối ưu tốc độ tải trang, bộ nhớ đệm và hiệu năng xử lý',
    reviewLineEn: 'several screens take too long to load during busy sessions.',
    reviewLineVi: 'một số trang tải khá chậm và bị khựng khi thao tác nhiều.',
  },
  bugs_reliability: {
    titleEn: 'Intermittent bugs & reliability drops',
    titleVi: 'Lỗi vặt & độ ổn định chưa cao',
    category: 'bug_fixes',
    upgradeEn: 'Fix intermittent state bugs and harden error handling',
    upgradeVi: 'Sửa triệt để các lỗi phát sinh và tăng cường kiểm soát ngoại lệ',
    reviewLineEn: 'I ran into unexpected glitches while saving changes.',
    reviewLineVi: 'mình gặp lỗi bất ngờ khi lưu dữ liệu hoặc chuyển trạng thái.',
  },
  pricing_value: {
    titleEn: 'Pricing feels high for current scope',
    titleVi: 'Mức giá chưa tương xứng giá trị',
    category: 'content_business',
    upgradeEn: 'Improve pricing presentation and strengthen core value propositions',
    upgradeVi: 'Cải thiện cách trình bày bảng giá và tăng giá trị gói cốt lõi',
    reviewLineEn: 'the price feels steep compared to what is included today.',
    reviewLineVi: 'mức giá hơi cao so với số lượng tính năng hiện có.',
  },
  missing_features: {
    titleEn: 'Key workflow features missing',
    titleVi: 'Thiếu một số tính năng thiết yếu',
    category: 'new_features',
    upgradeEn: 'Expand core workflow features requested by active customers',
    upgradeVi: 'Bổ sung các tính năng cốt lõi mà người dùng đang cần nhất',
    reviewLineEn: 'a couple of essential day-to-day features are still missing.',
    reviewLineVi: 'vẫn còn thiếu vài tính năng quan trọng cho nhu cầu hằng ngày.',
  },
  accessibility_contrast: {
    titleEn: 'Keyboard & accessibility gaps',
    titleVi: 'Thiếu hỗ trợ phím tắt & khả năng tiếp cận',
    category: 'ui_ux',
    upgradeEn: 'Improve keyboard navigation, focus rings, and text contrast',
    upgradeVi: 'Cải thiện độ tương phản, focus ring và điều hướng bàn phím',
    reviewLineEn: 'contrast and keyboard accessibility need attention.',
    reviewLineVi: 'độ tương phản chữ và hỗ trợ điều hướng bàn phím còn yếu.',
  },
  content_clarity: {
    titleEn: 'Unclear documentation & copy',
    titleVi: 'Nội dung & giải thích tính năng chưa rõ',
    category: 'content_business',
    upgradeEn: 'Clarify product messaging, guides, and customer-facing copy',
    upgradeVi: 'Làm rõ tài liệu hướng dẫn, nhãn nút và thông điệp sản phẩm',
    reviewLineEn: 'the copy and labels do not clearly explain how advanced options work.',
    reviewLineVi: 'nội dung giải thích tính năng chưa rõ ràng với người mới.',
  },
};

const PRAISE_PHRASES: Record<ExperienceDimensionKey, { en: string; vi: string }> = {
  easeOfUse: {
    en: 'The workflow is intuitive and quick to pick up.',
    vi: 'Luồng thao tác rất trực quan và dễ làm quen.',
  },
  userInterface: {
    en: 'Clean visual layout and thoughtful presentation.',
    vi: 'Giao diện sạch sẽ, bố cục nhìn rất dễ chịu.',
  },
  navigation: {
    en: 'Finding core views takes just a click.',
    vi: 'Chuyển đổi giữa các mục chức năng rất nhanh gọn.',
  },
  performance: {
    en: 'Everything responds snappily without sluggishness.',
    vi: 'Phản hồi nhanh mượt, gần như không bị độ trễ.',
  },
  reliability: {
    en: 'Rock-solid stability through daily workflows.',
    vi: 'Vận hành ổn định, chưa gặp lỗi vặt nào.',
  },
  featureUsefulness: {
    en: 'The core utility solves a real everyday pain point.',
    vi: 'Tính năng cốt lõi giải quyết đúng vấn đề thực tế.',
  },
  featureCompleteness: {
    en: 'Covers all the key tools needed out of the box.',
    vi: 'Đầy đủ tính năng cần thiết ngay khi vừa dùng.',
  },
  accessibility: {
    en: 'Readable typography and accessible controls.',
    vi: 'Chữ dễ đọc và thao tác thân thiện với mọi người dùng.',
  },
  contentQuality: {
    en: 'Helpful, well-written information throughout.',
    vi: 'Thông tin hướng dẫn và nội dung trình bày rõ ràng.',
  },
  valueForMoney: {
    en: 'Strong value for what it delivers.',
    vi: 'Mức giá rất hợp lý so với hiệu quả mang lại.',
  },
  customerSupport: {
    en: 'Helpful guidance and responsive support cues.',
    vi: 'Hỗ trợ người dùng tận tình và dễ tìm câu trả lời.',
  },
  expectationFit: {
    en: 'Matches what it promises right on the landing page.',
    vi: 'Trải nghiệm thực tế đúng như kỳ vọng ban đầu.',
  },
};

const DIMENSION_TO_COMPLAINT: Partial<Record<ExperienceDimensionKey, ComplaintTopicKey>> = {
  navigation: 'mobile_navigation',
  userInterface: 'mobile_navigation',
  easeOfUse: 'onboarding_clarity',
  expectationFit: 'onboarding_clarity',
  performance: 'slow_performance',
  reliability: 'bugs_reliability',
  valueForMoney: 'pricing_value',
  featureCompleteness: 'missing_features',
  featureUsefulness: 'missing_features',
  accessibility: 'accessibility_contrast',
  contentQuality: 'content_clarity',
};

const REVIEWER_NAMES = [
  'Minh Tran',
  'Linh Nguyen',
  'Alex Rivera',
  'Sarah Chen',
  'David Kim',
  'Thao Le',
  'Jordan Patel',
  'Maya Lin',
  'Hoang Pham',
  'Elena Vance',
];

function computeWeightedExperienceScore(
  dims: ExperienceDimensions,
  category: StudioIdeaCategory
): number {
  const weights = CATEGORY_DIM_WEIGHTS[category] ?? {};
  let sum = 0;
  let wSum = 0;
  for (const key of ALL_DIM_KEYS) {
    const w = weights[key] ?? 1.0;
    sum += dims[key] * w;
    wSum += w;
  }
  return sum / Math.max(1, wSum);
}

/**
 * Generates authentic written customer reviews for a newly acquired or active user cohort.
 * Returns empty array if zero simulated users are present.
 */
export function generateReviewsForUserCohort(params: {
  productId: string;
  productTitle: string;
  category: StudioIdeaCategory;
  productVersionId: string;
  versionNumber: string;
  experienceDimensions: ExperienceDimensions;
  activeUsers: number;
  cohortSize: number;
  acquisitionSource: ReviewAcquisitionSource;
  existingReviewsCount: number;
  simEpochMs: number;
  seed: number;
  locale: Locale;
  maxToGenerate?: number;
}): UserReview[] {
  if (params.activeUsers <= 0 || params.cohortSize <= 0) {
    return [];
  }

  // Realistic conversion from user cohort -> review writer (small products start with few or 0 reviews)
  const rollRate = 0.08 + deterministicFloat(params.seed + 3) * 0.1;
  let desired = Math.floor(params.cohortSize * rollRate);
  if (
    desired === 0 &&
    params.cohortSize >= 6 &&
    deterministicFloat(params.seed + params.existingReviewsCount * 7) > 0.35
  ) {
    desired = 1;
  }
  const cap = params.maxToGenerate ?? 4;
  const count = Math.min(cap, Math.max(0, desired));
  if (count === 0) return [];

  const segments: ReviewerSegment[] = [
    'first_time_visitor',
    'power_user',
    'mobile_user',
    'business_buyer',
    'niche_enthusiast',
  ];

  const reviews: UserReview[] = [];
  for (let i = 0; i < count; i += 1) {
    const rSeed = params.seed + i * 97 + params.existingReviewsCount * 19;
    const segment = segments[Math.floor(deterministicFloat(rSeed + 1) * segments.length)];

    // Per-reviewer sample around product's true experience dimensions
    const sampleDims = { ...params.experienceDimensions };
    for (let k = 0; k < ALL_DIM_KEYS.length; k += 1) {
      const key = ALL_DIM_KEYS[k];
      let bias = (deterministicFloat(rSeed + k * 11) - 0.5) * 0.7;
      if (segment === 'mobile_user' && (key === 'navigation' || key === 'accessibility')) {
        bias -= 0.35;
      }
      if (segment === 'niche_enthusiast' && key === 'featureUsefulness') {
        bias += 0.35;
      }
      sampleDims[key] = clampScore(sampleDims[key] + bias);
    }

    // Paid ad visitors tend to have stricter expectations
    const sourceShift =
      params.acquisitionSource === 'ads'
        ? -0.25
        : params.acquisitionSource === 'outreach' || params.acquisitionSource === 'referral'
        ? 0.2
        : 0;

    const weighted = computeWeightedExperienceScore(sampleDims, params.category) + sourceShift;
    const starRating = Math.max(1, Math.min(5, Math.round(weighted)));

    // Find strongest & weakest experience dimension for coherent feedback
    const sorted = [...ALL_DIM_KEYS].sort((a, b) => sampleDims[a] - sampleDims[b]);
    const weakestKey = sorted[0];
    const strongestKey = sorted[sorted.length - 1];
    const complaintTopic =
      sampleDims[weakestKey] < 3.85 ? DIMENSION_TO_COMPLAINT[weakestKey] ?? 'onboarding_clarity' : null;

    const isVi = isVietnameseLocale(params.locale);
    const praiseText = PRAISE_PHRASES[strongestKey][isVi ? 'vi' : 'en'];
    const compMeta = complaintTopic ? COMPLAINT_META[complaintTopic] : null;

    const reviewTitle =
      starRating >= 4
        ? compMeta
          ? isVi
            ? `${params.productTitle} hữu ích, nhưng ${compMeta.titleVi.toLowerCase()}`
            : `Useful overall, though ${compMeta.titleEn.toLowerCase()} needs polish`
          : isVi
          ? `Rất hài lòng với ${params.productTitle}`
          : `Smooth experience on ${params.productTitle}`
        : compMeta
        ? isVi
          ? `Gặp trở ngại: ${compMeta.titleVi}`
          : `Frustrating ${compMeta.titleEn.toLowerCase()}`
        : isVi
        ? `Trải nghiệm chưa đạt kỳ vọng`
        : `Fell short of expectations`;

    const reviewText = compMeta
      ? isVi
        ? `${praiseText} Tuy nhiên, ${compMeta.reviewLineVi} (Phiên bản ${params.versionNumber})`
        : `${praiseText} However, ${compMeta.reviewLineEn} (Version ${params.versionNumber})`
      : isVi
      ? `${praiseText} Trải nghiệm đồng đều trên phiên bản ${params.versionNumber}.`
      : `${praiseText} Consistent experience on version ${params.versionNumber}.`;

    reviews.push({
      reviewId: `rev_${params.productId}_${params.simEpochMs}_${params.existingReviewsCount + i + 1}`,
      productId: params.productId,
      productVersionId: params.productVersionId,
      versionNumber: params.versionNumber,
      reviewerName: REVIEWER_NAMES[(params.existingReviewsCount + i) % REVIEWER_NAMES.length],
      reviewerSegment: segment,
      rating: starRating,
      reviewTitle,
      reviewText,
      experienceDimensions: sampleDims,
      acquisitionSource: params.acquisitionSource,
      complaintTopic,
      praiseTopic: strongestKey,
      createdAt: params.simEpochMs,
    });
  }

  return reviews;
}

export function summarizeProductReviews(
  reviews: UserReview[] | undefined,
  fallbackDimensions?: ExperienceDimensions
): ProductReviewSummary {
  const list = reviews ?? [];
  const totalReviewCount = list.length;
  const dist: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  const dimSums: Record<ExperienceDimensionKey, number> = {
    easeOfUse: 0,
    userInterface: 0,
    navigation: 0,
    performance: 0,
    reliability: 0,
    featureUsefulness: 0,
    featureCompleteness: 0,
    accessibility: 0,
    contentQuality: 0,
    valueForMoney: 0,
    customerSupport: 0,
    expectationFit: 0,
  };

  const versionMap = new Map<string, { sum: number; count: number }>();
  const complaintCounts = new Map<ComplaintTopicKey, number>();
  let starSum = 0;

  for (const rev of list) {
    const s = Math.max(1, Math.min(5, Math.round(rev.rating))) as 1 | 2 | 3 | 4 | 5;
    dist[s] += 1;
    starSum += s;

    for (const k of ALL_DIM_KEYS) {
      dimSums[k] += rev.experienceDimensions?.[k] ?? 3.5;
    }

    const vCur = versionMap.get(rev.versionNumber) ?? { sum: 0, count: 0 };
    vCur.sum += s;
    vCur.count += 1;
    versionMap.set(rev.versionNumber, vCur);

    if (rev.complaintTopic) {
      complaintCounts.set(
        rev.complaintTopic,
        (complaintCounts.get(rev.complaintTopic) ?? 0) + 1
      );
    }
  }

  const rawAverageRating =
    totalReviewCount > 0 ? Math.round((starSum / totalReviewCount) * 10) / 10 : null;
  // Bayesian smoothing with C=5, prior=3.4 so small review counts stay grounded & honest
  const bayesianRating =
    totalReviewCount > 0
      ? Math.round(((5 * 3.4 + starSum) / (5 + totalReviewCount)) * 10) / 10
      : null;

  const confidenceLevel: ProductReviewSummary['confidenceLevel'] =
    totalReviewCount === 0
      ? 'none'
      : totalReviewCount < 10
      ? 'low_sample'
      : totalReviewCount < 35
      ? 'moderate'
      : 'high';

  const dimensionAverages: ExperienceDimensions = {
    ...(fallbackDimensions ?? {
      easeOfUse: 3.5,
      userInterface: 3.5,
      navigation: 3.5,
      performance: 3.5,
      reliability: 3.5,
      featureUsefulness: 3.5,
      featureCompleteness: 3.5,
      accessibility: 3.5,
      contentQuality: 3.5,
      valueForMoney: 3.5,
      customerSupport: 3.5,
      expectationFit: 3.5,
    }),
  };

  if (totalReviewCount > 0) {
    for (const k of ALL_DIM_KEYS) {
      dimensionAverages[k] = Math.round((dimSums[k] / totalReviewCount) * 10) / 10;
    }
  }

  const byVersion = Array.from(versionMap.entries()).map(([versionNumber, v]) => ({
    versionNumber,
    reviewCount: v.count,
    averageRating: Math.round((v.sum / v.count) * 10) / 10,
  }));

  const recurringComplaints: RecurringComplaintSummary[] = Array.from(
    complaintCounts.entries()
  )
    .sort((a, b) => b[1] - a[1])
    .map(([topic, count]) => {
      const meta = COMPLAINT_META[topic];
      return {
        topic,
        count,
        titleEn: meta.titleEn,
        titleVi: meta.titleVi,
        suggestedCategory: meta.category,
        suggestedDescriptionEn: meta.upgradeEn,
        suggestedDescriptionVi: meta.upgradeVi,
      };
    });

  const sortedDims = ALL_DIM_KEYS.map((key) => ({
    key,
    score: dimensionAverages[key],
  })).sort((a, b) => b.score - a.score);

  return {
    totalReviewCount,
    rawAverageRating,
    bayesianRating,
    confidenceLevel,
    isLowSample: totalReviewCount > 0 && totalReviewCount < 10,
    distribution: dist,
    dimensionAverages,
    byVersion,
    recurringComplaints,
    positiveHighlights: sortedDims.slice(0, 3),
    negativeHighlights: sortedDims.slice(-3).reverse(),
  };
}

export const UPGRADE_CATEGORY_LABELS: Record<
  UpgradeImprovementCategory,
  { en: string; vi: string; hintEn: string; hintVi: string }
> = {
  bug_fixes: {
    en: 'Bug Fixes',
    vi: 'Sửa lỗi & Ổn định',
    hintEn: 'Fix known bugs, broken flows & compatibility issues',
    hintVi: 'Sửa lỗi đã biết, luồng bị hỏng & lỗi tương thích',
  },
  new_features: {
    en: 'New Features',
    vi: 'Tính năng Mới',
    hintEn: 'Add new capabilities, pages or integrations',
    hintVi: 'Thêm tính năng mới, màn hình hoặc tích hợp mới',
  },
  ui_ux: {
    en: 'UI/UX Improvements',
    vi: 'Cải thiện UI/UX',
    hintEn: 'Improve navigation, mobile layout, onboarding & accessibility',
    hintVi: 'Cải thiện điều hướng, mobile responsive, onboarding & truy cập',
  },
  performance: {
    en: 'Performance Optimization',
    vi: 'Tối ưu Hiệu năng',
    hintEn: 'Improve load speed, caching & reduce processing',
    hintVi: 'Tăng tốc tải trang, cache & giảm giật lag',
  },
  security_reliability: {
    en: 'Security & Reliability',
    vi: 'Bảo mật & Tin cậy',
    hintEn: 'Harden auth, validation, error recovery & data safety',
    hintVi: 'Tăng cường xác thực, kiểm tra đầu vào & phục hồi lỗi',
  },
  content_business: {
    en: 'Content & Business',
    vi: 'Nội dung & Kinh doanh',
    hintEn: 'Refine conversion copy, pricing clarity & onboarding retention',
    hintVi: 'Tối ưu bảng giá, nội dung chuyển đổi & giữ chân khách',
  },
  refactoring: {
    en: 'Refactoring & Tech Debt',
    vi: 'Tái cấu trúc Mã nguồn',
    hintEn: 'Clean up modules, test coverage & maintainability',
    hintVi: 'Làm gọn kiến trúc, tăng test coverage & dễ bảo trì',
  },
};
