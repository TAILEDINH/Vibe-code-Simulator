import type { Locale } from '../../i18n/types';
import { getModelDisplayName, getProviderDisplayName } from '../ai/displayFormat';
import { UsageRecord } from '../ai/types';
import { StudioIdeaCategory } from '../projects/ideaCatalog';
import { ProjectDefect, ProjectUsageBreakdown, computeProjectUsageBreakdown } from '../projects/tokenEconomy';
import type { StudioProject } from '../projects/projectOrchestrator';
import {
  ProductBusinessMetrics,
  createInitialBusinessMetrics,
} from './businessEconomy';
import {
  type ExperienceDimensions,
  type ReviewAcquisitionSource,
  type UserReview,
  applyUpgradeEffectToExperienceDimensions,
  buildInitialExperienceDimensions,
  generateReviewsForUserCohort,
  summarizeProductReviews,
} from './userReviews';
import {
  type ProductStrategyConfig,
  evaluateProductMarketFit,
} from './productStrategy';
import type { ProjectQualityBreakdown } from '../academy/competencySystem';
import type { SkillId, SkillState } from '../../types/game';

export type ProductLifecycleStatus = 'delivered' | 'updating' | 'archived';

export interface ProductVersionBusinessSnapshot {
  activeUsers: number;
  payingCustomers: number;
  retentionRate: number;
  churnRate: number;
  dailyRevenue: number;
  lifetimeRevenue: number;
  publicUserRating: number | null;
  totalReviewCount: number;
}

export interface ProductPreUpgradeBaseline {
  qualityScore: number;
  qualityBreakdown?: ProjectQualityBreakdown;
  experienceDimensions: ExperienceDimensions;
  knownIssuesCount: number;
  retentionRate: number;
  activeUsers: number;
  dailyRevenue: number;
  publicUserRating: number | null;
  totalReviewCount: number;
}

export interface ProductVersionSnapshot {
  versionId: string;
  productId: string;
  version: string;
  sourceProjectId: string;
  sourceUpgradeProjectId?: string | null;
  previousVersionId?: string | null;
  deliveredAtSimMs: number;
  qualityScore: number;
  qualityBreakdown?: ProjectQualityBreakdown;
  improvementCategories?: import('./userReviews').UpgradeImprovementCategory[];
  experienceDimensions?: ExperienceDimensions;
  appliedCompetencies?: string[];
  businessSnapshot?: ProductVersionBusinessSnapshot;
  preUpgradeSnapshot?: ProductPreUpgradeBaseline;
  featureSummary: string[];
  featureChanges?: string[];
  bugFixes?: string[];
  knownIssues: ProjectDefect[];
  totalTokenUsage: number;
  totalEstimatedCost: number;
  artifactReferences?: string[];
  deliveryNotes: string;
}

export interface ProductRecord {
  productId: string;
  sourceProjectId: string;
  title: string;
  description: string;
  category: StudioIdeaCategory;
  visualDirection: string;
  productType: string;
  version: string;
  currentVersionId: string;
  creationDate: number;
  deliveryDate: number;
  updatedAt?: number;
  currentStatus: ProductLifecycleStatus;
  /** Authoritative internal AI / Technical Quality Assessment (0..100). Separate from customer reviews! */
  qualityScore: number;
  technicalQualityScore: number;
  qualityBreakdown?: ProjectQualityBreakdown;
  /** Public Customer Rating (1.0..5.0) computed strictly from UserReview cohort; null until reviewed. */
  publicUserRating: number | null;
  researchReportId?: string | null;
  targetMarketId?: string | null;
  targetIndustryId?: string | null;
  targetRegionId?: string | null;
  targetSegmentId?: string | null;
  targetSegmentIds?: string[];
  segmentPerformance?: Record<
    string,
    {
      marketId: string;
      segmentId: string;
      buyerUnit: import('../economy/marketUnits').BuyerUnitKind;
      payingCustomers: number;
      periodRevenueUsd: number;
    }
  >;
  totalReviewCount: number;
  activeUsers: number;
  experienceDimensions: ExperienceDimensions;
  reviews: UserReview[];
  featureSummary: string[];
  knownIssues: ProjectDefect[];
  qaSummary: string;
  technologyStack: string[];
  relatedArtifacts: string[];
  developmentHistory: Array<{
    stage: string;
    taskName: string;
    agentRole: string;
    modelId: string;
    tokensUsed: number;
  }>;
  usageBreakdown: ProjectUsageBreakdown;
  totalTokenUsage: number;
  totalEstimatedCost: number;
  deliveryNotes: string;
  businessMetrics?: ProductBusinessMetrics;
  /** Structured Target Audience + Core Features + PMF configuration (undefined on legacy saves -> Not Configured) */
  productStrategy?: ProductStrategyConfig;
  versions: ProductVersionSnapshot[];
}

function incrementSemanticVersion(
  currentVersion: string,
  scope: 'mvp' | 'standard' | 'ambitious',
  categories?: string[]
): string {
  const cleaned = currentVersion.replace(/^v/i, '');
  const parts = cleaned.split('.').map((n) => parseInt(n, 10));
  const major = Number.isFinite(parts[0]) ? parts[0] : 1;
  const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
  const patch = Number.isFinite(parts[2]) ? parts[2] : 0;
  if (scope === 'ambitious') return `v${major + 1}.0.0`;
  if (categories && categories.length > 0) {
    if (categories.includes('new_features')) {
      return `v${major}.${minor + 1}.0`;
    }
    if (categories.includes('ui_ux') || categories.includes('content_business')) {
      return scope === 'standard' ? `v${major}.${minor + 1}.0` : `v${major}.${minor}.${patch + 1}`;
    }
    // bug_fixes, performance, security_reliability, refactoring -> Patch increment unless standard/ambitious explicitly chosen
    if (scope === 'mvp') {
      return `v${major}.${minor}.${patch + 1}`;
    }
  }
  if (scope === 'standard') return `v${major}.${minor + 1}.0`;
  return `v${major}.${minor}.${patch + 1}`;
}

/**
 * Registers a completed & QA-verified StudioProject into the canonical Product Registry.
 * Strictly idempotent: re-running or reloading never duplicates records.
 * Supports creating new versions when `project.targetProductId` references an existing ProductRecord.
 */
export function registerDeliveredProductFromProject(params: {
  registry: ProductRecord[];
  project: StudioProject;
  ledger: UsageRecord[];
  deliveredAtSimMs: number;
  skills?: Record<SkillId, SkillState>;
}): {
  ok: boolean;
  nextRegistry: ProductRecord[];
  product?: ProductRecord;
  error?: string;
} {
  const { registry, project, ledger, deliveredAtSimMs, skills } = params;

  if (project.state !== 'completed') {
    return { ok: false, nextRegistry: registry, error: 'project_not_completed' };
  }
  const hasCriticalUnresolved = (project.defects ?? []).some(
    (d) => !d.resolved && d.severity === 'critical'
  );
  if (project.qaStatus === 'failed' || hasCriticalUnresolved) {
    return { ok: false, nextRegistry: registry, error: 'qa_failed_blocking_delivery' };
  }

  // Idempotency guard: if sourceProjectId is already recorded in any product version, return unchanged!
  const existingBySource = registry.find(
    (p) =>
      p.sourceProjectId === project.id ||
      p.versions.some((v) => v.sourceProjectId === project.id)
  );
  if (existingBySource) {
    return { ok: true, nextRegistry: registry, product: existingBySource };
  }

  const breakdown = computeProjectUsageBreakdown(project.requestIds, ledger);
  const totalTokens = Math.max(project.totalTokensUsed, breakdown.totalTokens);
  const totalCost = Math.max(project.totalCostUsd, breakdown.totalCostUsd);
  const unresolvedIssues = (project.defects ?? []).filter((d) => !d.resolved);
  const stack = Array.from(
    new Set([
      getProviderDisplayName(project.providerId),
      getModelDisplayName(project.mainModelId),
      'TypeScript',
      '2.5D Cozy Studio Architecture',
    ])
  );
  const devHistory = [...project.timeline]
    .reverse()
    .map((t) => ({
      stage: t.stage,
      taskName: t.taskName,
      agentRole: t.agentRole,
      modelId: t.modelId,
      tokensUsed: t.tokensUsed,
    }));

  const targetExisting =
    (project.targetProductId
      ? registry.find((p) => p.productId === project.targetProductId)
      : undefined) ??
    (project.upgradeMeta?.parentProductId
      ? registry.find((p) => p.productId === project.upgradeMeta!.parentProductId)
      : undefined);

  const fileRefs = Array.from(
    new Set([
      ...(project.contextState?.accumulatedArtifacts ?? []),
      ...(project.workspaceFiles?.map((f) => f.path) ?? []),
    ])
  ).slice(-24);

  if (targetExisting) {
    const nextVersion = incrementSemanticVersion(
      targetExisting.version,
      project.scope,
      project.upgradeMeta?.improvementCategories
    );
    const nextVersionId = `${targetExisting.productId}_${nextVersion}_${project.id}`;
    const resolvedFixes = (project.defects ?? [])
      .filter((d) => d.resolved)
      .map((d) => d.title);
    const addedFeatures = project.coreFeatures.filter(
      (f) => !targetExisting.featureSummary.includes(f)
    );
    const featureChanges =
      addedFeatures.length > 0
        ? addedFeatures
        : project.upgradeMeta?.improvementDescription
        ? [project.upgradeMeta.improvementDescription]
        : [`${nextVersion} targeted improvements`];

    const prevExp =
      targetExisting.experienceDimensions ??
      buildInitialExperienceDimensions({
        category: targetExisting.category,
        qualityScore: targetExisting.qualityScore,
        knownIssues: targetExisting.knownIssues,
      });

    const groundedUpgradeTarget = project.qualityBreakdown
      ? buildInitialExperienceDimensions({
          category: targetExisting.category,
          qualityScore: project.qualityScore,
          knownIssues: unresolvedIssues,
          designSkillLevel: skills?.design?.level,
          productSkillLevel: skills?.product?.level,
          monetizationModel:
            project.monetizationModel ?? targetExisting.businessMetrics?.monetizationModel,
          pricingUsd: targetExisting.businessMetrics?.pricingUsd,
          scope: project.scope,
          qualityBreakdown: project.qualityBreakdown,
          seed: deliveredAtSimMs,
        })
      : undefined;

    const nextExp = applyUpgradeEffectToExperienceDimensions(
      prevExp,
      project.upgradeMeta?.improvementCategories ?? ['ui_ux'],
      resolvedFixes.length,
      project.upgradeMeta?.improvementDescription ?? project.mainProblem,
      project.qualityScore,
      groundedUpgradeTarget
    );
    const revSummary = summarizeProductReviews(targetExisting.reviews, nextExp);

    // Quality-grounded retention recalculation: NEVER award an unconditional flat +4% boost
    // when quality did not improve or defects remain unresolved.
    const qualityDelta = project.qualityScore - targetExisting.qualityScore;
    const prevKnownCount = (targetExisting.knownIssues ?? []).filter((d) => !d.resolved).length;
    const bugsNetResolved = Math.max(0, prevKnownCount - unresolvedIssues.length);
    const nextBusinessMetrics = targetExisting.businessMetrics
      ? (() => {
          const prevBm = targetExisting.businessMetrics!;
          const targetRetention = Math.max(
            0.45,
            Math.min(
              0.96,
              0.56 +
                (project.qualityScore / 100) * 0.36 -
                Math.min(0.28, unresolvedIssues.length * 0.08)
            )
          );
          const meaningfulQualityLift = qualityDelta > 0 || bugsNetResolved > 0;
          const retentionLift = meaningfulQualityLift
            ? Math.min(
                0.08,
                Math.max(0, qualityDelta * 0.004) + bugsNetResolved * 0.025
              )
            : 0;
          const nextRetentionRaw =
            qualityDelta < 0 || unresolvedIssues.length > prevKnownCount
              ? Math.min(prevBm.retentionRate, targetRetention)
              : meaningfulQualityLift
              ? Math.min(0.96, Math.max(prevBm.retentionRate, Math.min(targetRetention + 0.03, prevBm.retentionRate + retentionLift)))
              : prevBm.retentionRate;
          const nextRetention = Math.round(nextRetentionRaw * 100) / 100;
          return {
            ...prevBm,
            developmentAiCost:
              Math.round(
                (prevBm.developmentAiCost +
                  (breakdown.actualApiCostUsd || totalCost)) *
                  100
              ) / 100,
            retentionRate: nextRetention,
            churnRate: Math.round((1 - nextRetention) * 100) / 100,
          };
        })()
      : createInitialBusinessMetrics({
          category: project.category,
          monetizationModel: project.monetizationModel,
          qualityScore: project.qualityScore,
          knownIssuesCount: unresolvedIssues.length,
          developmentAiCost: breakdown.actualApiCostUsd || totalCost,
        });

    const preUpgradeSnapshot: ProductPreUpgradeBaseline = {
      qualityScore: targetExisting.qualityScore,
      ...(targetExisting.qualityBreakdown
        ? { qualityBreakdown: targetExisting.qualityBreakdown }
        : {}),
      experienceDimensions: prevExp,
      knownIssuesCount: prevKnownCount,
      retentionRate: targetExisting.businessMetrics?.retentionRate ?? 0.7,
      activeUsers:
        targetExisting.businessMetrics?.activeUsers ?? targetExisting.activeUsers ?? 0,
      dailyRevenue: targetExisting.businessMetrics?.dailyRevenue ?? 0,
      publicUserRating: targetExisting.publicUserRating,
      totalReviewCount: targetExisting.totalReviewCount,
    };

    const snapshot: ProductVersionSnapshot = {
      versionId: nextVersionId,
      productId: targetExisting.productId,
      version: nextVersion,
      sourceProjectId: project.id,
      sourceUpgradeProjectId: project.id,
      previousVersionId: targetExisting.currentVersionId ?? targetExisting.versions[targetExisting.versions.length - 1]?.versionId ?? null,
      deliveredAtSimMs,
      qualityScore: project.qualityScore,
      ...(project.qualityBreakdown ? { qualityBreakdown: project.qualityBreakdown } : {}),
      improvementCategories: project.upgradeMeta?.improvementCategories
        ? [...project.upgradeMeta.improvementCategories]
        : undefined,
      experienceDimensions: nextExp,
      appliedCompetencies: project.qualityBreakdown?.appliedCompetencies
        ? [...project.qualityBreakdown.appliedCompetencies]
        : project.appliedCompetencies
        ? [...project.appliedCompetencies]
        : [],
      businessSnapshot: {
        activeUsers: nextBusinessMetrics.activeUsers,
        payingCustomers: nextBusinessMetrics.payingCustomers,
        retentionRate: nextBusinessMetrics.retentionRate,
        churnRate: nextBusinessMetrics.churnRate,
        dailyRevenue: nextBusinessMetrics.dailyRevenue,
        lifetimeRevenue: nextBusinessMetrics.lifetimeRevenue,
        publicUserRating: revSummary.rawAverageRating,
        totalReviewCount: revSummary.totalReviewCount,
      },
      preUpgradeSnapshot,
      featureSummary: Array.from(new Set([...targetExisting.featureSummary, ...project.coreFeatures])),
      featureChanges,
      bugFixes: resolvedFixes,
      knownIssues: unresolvedIssues,
      totalTokenUsage: totalTokens,
      totalEstimatedCost: totalCost,
      artifactReferences: fileRefs,
      deliveryNotes:
        project.upgradeMeta?.improvementDescription
          ? `${nextVersion}: ${project.upgradeMeta.improvementDescription}`
          : project.deliverableSummary ??
            `Updated to ${nextVersion} (${project.coreFeatures.length} features).`,
    };

    const updated: ProductRecord = {
      ...targetExisting,
      sourceProjectId: project.id,
      title: targetExisting.title,
      description: targetExisting.description || project.vision,
      visualDirection: project.visualDirection || targetExisting.visualDirection,
      version: nextVersion,
      currentVersionId: nextVersionId,
      deliveryDate: deliveredAtSimMs,
      updatedAt: deliveredAtSimMs,
      currentStatus: 'delivered',
      qualityScore: project.qualityScore,
      technicalQualityScore: project.qualityScore,
      ...(project.qualityBreakdown ? { qualityBreakdown: project.qualityBreakdown } : {}),
      publicUserRating: revSummary.rawAverageRating,
      totalReviewCount: revSummary.totalReviewCount,
      activeUsers: nextBusinessMetrics.activeUsers,
      experienceDimensions: nextExp,
      reviews: targetExisting.reviews ?? [],
      featureSummary: Array.from(new Set([...targetExisting.featureSummary, ...project.coreFeatures])),
      knownIssues: unresolvedIssues,
      qaSummary: `AI Quality ${project.qualityScore}/100 • QA ${project.qaStatus ?? 'passed'} • ${unresolvedIssues.length} open issues`,
      technologyStack: Array.from(new Set([...targetExisting.technologyStack, ...stack])),
      relatedArtifacts: Array.from(
        new Set([...targetExisting.relatedArtifacts, ...fileRefs])
      ).slice(-24),
      developmentHistory: [...targetExisting.developmentHistory, ...devHistory].slice(-40),
      usageBreakdown: breakdown,
      totalTokenUsage: targetExisting.totalTokenUsage + totalTokens,
      totalEstimatedCost:
        Math.round((targetExisting.totalEstimatedCost + totalCost) * 1_000_000) / 1_000_000,
      deliveryNotes: snapshot.deliveryNotes,
      businessMetrics: nextBusinessMetrics,
      productStrategy: (() => {
        const baseStrat = project.productStrategy?.configured
          ? project.productStrategy
          : targetExisting.productStrategy;
        if (!baseStrat?.configured) return targetExisting.productStrategy;
        const newlyDelivered = baseStrat.selectedFeatures.map((f) => f.featureId);
        const mergedDelivered = Array.from(
          new Set([...(targetExisting.productStrategy?.deliveredFeatureIds ?? []), ...newlyDelivered])
        );
        const nextStrat: ProductStrategyConfig = {
          ...baseStrat,
          deliveredFeatureIds: mergedDelivered,
        };
        const priceUsd = targetExisting.businessMetrics?.pricingUsd ?? 12;
        nextStrat.lastPmfEvaluation = evaluateProductMarketFit({
          strategy: nextStrat,
          pricingUsd: priceUsd,
          qualityScore: project.qualityScore,
          usePlannedForPreview: false,
        });
        return nextStrat;
      })(),
      versions: [...targetExisting.versions, snapshot],
    };

    return {
      ok: true,
      product: updated,
      nextRegistry: registry.map((p) => (p.productId === updated.productId ? updated : p)),
    };
  }

  const productId = `prod_${project.id}`;
  const initialVersion = 'v1.0.0';
  const initialVersionId = `${productId}_${initialVersion}_${project.id}`;
  const initialExp = buildInitialExperienceDimensions({
    category: project.category,
    qualityScore: project.qualityScore,
    knownIssues: unresolvedIssues,
    designSkillLevel: skills?.design?.level,
    productSkillLevel: skills?.product?.level,
    monetizationModel: project.monetizationModel,
    scope: project.scope,
    qualityBreakdown: project.qualityBreakdown,
    seed: project.createdAtSimMs,
  });

  const initialBusinessMetrics = createInitialBusinessMetrics({
    category: project.category,
    monetizationModel: project.monetizationModel,
    qualityScore: project.qualityScore,
    knownIssuesCount: unresolvedIssues.length,
    developmentAiCost: breakdown.actualApiCostUsd || totalCost,
  });

  const snapshot: ProductVersionSnapshot = {
    versionId: initialVersionId,
    productId,
    version: initialVersion,
    sourceProjectId: project.id,
    sourceUpgradeProjectId: null,
    previousVersionId: null,
    deliveredAtSimMs,
    qualityScore: project.qualityScore,
    ...(project.qualityBreakdown ? { qualityBreakdown: project.qualityBreakdown } : {}),
    experienceDimensions: initialExp,
    appliedCompetencies: project.qualityBreakdown?.appliedCompetencies
      ? [...project.qualityBreakdown.appliedCompetencies]
      : project.appliedCompetencies
      ? [...project.appliedCompetencies]
      : [],
    businessSnapshot: {
      activeUsers: 0,
      payingCustomers: 0,
      retentionRate: initialBusinessMetrics.retentionRate,
      churnRate: initialBusinessMetrics.churnRate,
      dailyRevenue: 0,
      lifetimeRevenue: 0,
      publicUserRating: null,
      totalReviewCount: 0,
    },
    featureSummary: [...project.coreFeatures],
    featureChanges: [...project.coreFeatures],
    bugFixes: [],
    knownIssues: unresolvedIssues,
    totalTokenUsage: totalTokens,
    totalEstimatedCost: totalCost,
    artifactReferences: fileRefs,
    deliveryNotes:
      project.deliverableSummary ??
      `Delivered ${initialVersion} via ${getProviderDisplayName(project.providerId)} (${getModelDisplayName(project.mainModelId)}).`,
  };

  const deliveredStrategy: ProductStrategyConfig | undefined = project.productStrategy?.configured
    ? (() => {
        const deliveredIds = project.productStrategy!.selectedFeatures.map((f) => f.featureId);
        const strat: ProductStrategyConfig = {
          ...project.productStrategy!,
          deliveredFeatureIds: deliveredIds,
        };
        const initPrice =
          project.monetizationModel === 'none' || project.monetizationModel === 'advertising'
            ? 0
            : project.monetizationModel === 'b2b_service'
            ? 120
            : 12;
        strat.lastPmfEvaluation = evaluateProductMarketFit({
          strategy: strat,
          pricingUsd: initPrice,
          qualityScore: project.qualityScore,
          usePlannedForPreview: false,
        });
        return strat;
      })()
    : undefined;

  const created: ProductRecord = {
    productId,
    sourceProjectId: project.id,
    title: project.title,
    description: project.vision,
    category: project.category,
    visualDirection: project.visualDirection,
    productType: project.category,
    version: initialVersion,
    currentVersionId: initialVersionId,
    creationDate: project.createdAtSimMs,
    deliveryDate: deliveredAtSimMs,
    updatedAt: deliveredAtSimMs,
    currentStatus: 'delivered',
    qualityScore: project.qualityScore,
    technicalQualityScore: project.qualityScore,
    ...(project.qualityBreakdown ? { qualityBreakdown: project.qualityBreakdown } : {}),
    publicUserRating: null, // No simulated users or reviews yet on initial Day-0 delivery!
    researchReportId: project.researchReportId ?? null,
    targetMarketId: project.targetMarketId ?? null,
    targetIndustryId: project.targetIndustryId ?? null,
    targetRegionId: project.targetRegionId ?? null,
    targetSegmentId: project.targetSegmentId ?? null,
    totalReviewCount: 0,
    activeUsers: 0,
    experienceDimensions: initialExp,
    reviews: [],
    featureSummary: [...project.coreFeatures],
    knownIssues: unresolvedIssues,
    qaSummary: `AI Quality ${project.qualityScore}/100 • QA ${project.qaStatus ?? 'passed'} • ${unresolvedIssues.length} open issues`,
    technologyStack: stack,
    relatedArtifacts: fileRefs,
    developmentHistory: devHistory,
    usageBreakdown: breakdown,
    totalTokenUsage: totalTokens,
    totalEstimatedCost: totalCost,
    deliveryNotes: snapshot.deliveryNotes,
    businessMetrics: initialBusinessMetrics,
    productStrategy: deliveredStrategy,
    versions: [snapshot],
  };

  return {
    ok: true,
    product: created,
    nextRegistry: [created, ...registry],
  };
}

export function archiveProductInRegistry(
  registry: ProductRecord[],
  productId: string
): ProductRecord[] {
  return registry.map((p) =>
    p.productId === productId ? { ...p, currentStatus: 'archived' } : p
  );
}

/**
 * Rolls back a ProductRecord to a preserved historical ProductVersionSnapshot
 * without deleting newer snapshots or overwriting past UserReviews.
 */
export function rollbackProductVersionInRegistry(
  registry: ProductRecord[],
  productId: string,
  targetVersionId: string,
  simEpochMs: number
): { ok: boolean; nextRegistry: ProductRecord[]; targetVersion?: string } {
  const prod = registry.find((p) => p.productId === productId);
  if (!prod) return { ok: false, nextRegistry: registry };
  const snap = prod.versions.find(
    (v) => v.versionId === targetVersionId || v.version === targetVersionId
  );
  if (!snap) return { ok: false, nextRegistry: registry };

  const updated: ProductRecord = {
    ...prod,
    version: snap.version,
    currentVersionId: snap.versionId ?? `${prod.productId}_${snap.version}`,
    updatedAt: simEpochMs,
    qualityScore: snap.qualityScore,
    technicalQualityScore: snap.qualityScore,
    ...(snap.qualityBreakdown ? { qualityBreakdown: snap.qualityBreakdown } : {}),
    ...(snap.experienceDimensions ? { experienceDimensions: snap.experienceDimensions } : {}),
    featureSummary: [...snap.featureSummary],
    knownIssues: [...snap.knownIssues],
    relatedArtifacts: snap.artifactReferences?.length ? [...snap.artifactReferences] : prod.relatedArtifacts,
    deliveryNotes: `Rolled back active release to ${snap.version} (${snap.deliveryNotes})`,
  };
  return {
    ok: true,
    targetVersion: snap.version,
    nextRegistry: registry.map((p) => (p.productId === productId ? updated : p)),
  };
}

/**
 * Generates real simulated UserReviews from an acquired/active user cohort
 * linked strictly to the product's active `currentVersionId` and `experienceDimensions`,
 * preserving every prior historical review.
 */
export function applyUserCohortReviewsToProduct(params: {
  product: ProductRecord;
  cohortSize: number;
  acquisitionSource: ReviewAcquisitionSource;
  simEpochMs: number;
  seed: number;
  locale: Locale;
  maxToGenerate?: number;
}): ProductRecord {
  const norm = normalizeProductRecord(params.product);
  const pmfForReviews = norm.productStrategy?.configured
    ? evaluateProductMarketFit({
        strategy: norm.productStrategy,
        pricingUsd: norm.businessMetrics?.pricingUsd ?? 12,
        qualityScore: norm.qualityScore,
        usePlannedForPreview: false,
      })
    : null;
  const toStarScale = (factor0To100: number) =>
    1 + (Math.max(0, Math.min(100, factor0To100)) / 100) * 4;
  const clampStar = (val: number) =>
    Math.round(Math.max(1, Math.min(5, val)) * 100) / 100;

  const effectiveDims = pmfForReviews
    ? {
        ...norm.experienceDimensions,
        expectationFit: clampStar(
          norm.experienceDimensions.expectationFit * 0.55 +
            toStarScale(pmfForReviews.factors.audienceFeatureAlignment) * 0.45
        ),
        valueForMoney: clampStar(
          norm.experienceDimensions.valueForMoney * 0.55 +
            toStarScale(pmfForReviews.factors.pricingFit) * 0.45
        ),
        featureCompleteness: clampStar(
          norm.experienceDimensions.featureCompleteness * 0.6 +
            toStarScale(pmfForReviews.factors.deliveryCompleteness) * 0.4
        ),
      }
    : norm.experienceDimensions;

  const newReviews = generateReviewsForUserCohort({
    productId: norm.productId,
    productTitle: norm.title,
    category: norm.category,
    productVersionId: norm.currentVersionId,
    versionNumber: norm.version,
    experienceDimensions: effectiveDims,
    activeUsers: norm.businessMetrics?.activeUsers ?? norm.activeUsers ?? 0,
    cohortSize: params.cohortSize,
    acquisitionSource: params.acquisitionSource,
    existingReviewsCount: norm.reviews.length,
    simEpochMs: params.simEpochMs,
    seed: params.seed,
    locale: params.locale,
    maxToGenerate: params.maxToGenerate,
  });
  if (newReviews.length === 0) return norm;
  const merged = [...norm.reviews, ...newReviews].slice(-120);
  const summary = summarizeProductReviews(merged, norm.experienceDimensions);
  return {
    ...norm,
    reviews: merged,
    publicUserRating: summary.rawAverageRating,
    totalReviewCount: summary.totalReviewCount,
    activeUsers: norm.businessMetrics?.activeUsers ?? norm.activeUsers ?? 0,
    updatedAt: params.simEpochMs,
  };
}

export function normalizeProductRecord(prod: ProductRecord): ProductRecord {
  const versions = (prod.versions ?? []).map((v, idx) => ({
    ...v,
    versionId: v.versionId ?? `${prod.productId}_${v.version}_${v.sourceProjectId ?? idx}`,
    productId: v.productId ?? prod.productId,
    previousVersionId:
      v.previousVersionId !== undefined
        ? v.previousVersionId
        : idx > 0
        ? prod.versions[idx - 1]?.versionId ?? `${prod.productId}_${prod.versions[idx - 1]?.version}`
        : null,
  }));
  const exp =
    prod.experienceDimensions ??
    buildInitialExperienceDimensions({
      category: prod.category,
      qualityScore: prod.qualityScore,
      knownIssues: prod.knownIssues ?? [],
      monetizationModel: prod.businessMetrics?.monetizationModel,
      pricingUsd: prod.businessMetrics?.pricingUsd,
    });
  const reviews = prod.reviews ?? [];
  const revSummary = summarizeProductReviews(reviews, exp);
  const bm =
    prod.businessMetrics ??
    createInitialBusinessMetrics({
      category: prod.category,
      qualityScore: prod.qualityScore,
      knownIssuesCount: (prod.knownIssues ?? []).length,
      developmentAiCost: prod.totalEstimatedCost,
    });
  const lastVer = versions[versions.length - 1];
  return {
    ...prod,
    currentVersionId: prod.currentVersionId ?? lastVer?.versionId ?? `${prod.productId}_${prod.version}`,
    technicalQualityScore: prod.technicalQualityScore ?? prod.qualityScore,
    publicUserRating: revSummary.rawAverageRating,
    totalReviewCount: revSummary.totalReviewCount,
    activeUsers: bm.activeUsers,
    experienceDimensions: exp,
    reviews,
    versions,
    businessMetrics: bm,
  };
}

export function backfillProductsFromCompletedProjects(
  existingRegistry: ProductRecord[],
  projects: StudioProject[],
  ledger: UsageRecord[]
): ProductRecord[] {
  let next = existingRegistry.map((prod) => normalizeProductRecord(prod));
  // Chronological order (oldest project first) so upgrade projects strictly attach to canonical parent!
  const chronological = [...projects].sort((a, b) => a.createdAtSimMs - b.createdAtSimMs);
  for (const proj of chronological) {
    if (proj.state === 'completed') {
      const res = registerDeliveredProductFromProject({
        registry: next,
        project: proj,
        ledger,
        deliveredAtSimMs: proj.completedAtSimMs ?? proj.createdAtSimMs,
      });
      if (res.ok) next = res.nextRegistry;
    }
  }
  return next.map((p) => normalizeProductRecord(p));
}
