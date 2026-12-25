import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import { meetsResearchDepthRequirement } from './difficulty';
import { validateTaxonomySelection } from './marketTaxonomy';
import type { DifficultyId, MarketResearchReport } from './types';

export type ResearchLifecycleState =
  | 'not_started'
  | 'scope_selected'
  | 'running'
  | 'generating_report'
  | 'validating_report'
  | 'completed'
  | 'failed';

export interface ResearchScopeMatcher {
  productCategoryId: StudioIdeaCategory;
  marketId?: string;
  taxonomyScopedKey?: string;
}

export interface ResearchValidationResult {
  valid: boolean;
  reasons: string[];
}

/**
 * SINGLE AUTHORITATIVE VALIDATOR for Market Research completion.
 * Shared by Research UI, Project Setup unlock gate, Save/Load, and Guided Objectives.
 *
 * A progress bar reaching 100%, a button click, or a raw `status: 'completed'` flag
 * NEVER unlocks Project Setup on its own — ALL integrity conditions must pass.
 */
export function validateResearchReportIntegrity(
  report: MarketResearchReport | null | undefined,
  difficulty: DifficultyId,
  expectedScope?: ResearchScopeMatcher,
  options?: { requireDifficultyDepth?: boolean }
): ResearchValidationResult {
  const reasons: string[] = [];
  if (!report || typeof report !== 'object') {
    return { valid: false, reasons: ['missing_report'] };
  }
  if (!report.id || typeof report.id !== 'string') {
    reasons.push('missing_report_id');
  }
  if (report.status !== 'completed') {
    reasons.push(`invalid_status:${report.status}`);
  }
  if (
    typeof report.completedAtSimMs !== 'number' ||
    !Number.isFinite(report.completedAtSimMs) ||
    report.completedAtSimMs < report.startedAtSimMs
  ) {
    reasons.push('incomplete_timestamp');
  }
  if (!report.industryId || !report.regionId || !report.segmentId) {
    reasons.push('incomplete_market_scope');
  }
  if (report.needsReclassification) {
    reasons.push('needs_reclassification');
  }
  if (
    (options?.requireDifficultyDepth ?? true) &&
    !meetsResearchDepthRequirement(report.depth, difficulty)
  ) {
    reasons.push('depth_below_difficulty_requirement');
  }
  if (report.productCategoryId && report.taxonomySelection) {
    const taxCheck = validateTaxonomySelection(
      report.productCategoryId as StudioIdeaCategory,
      report.taxonomySelection
    );
    if (!taxCheck.valid) {
      reasons.push(`invalid_taxonomy:${taxCheck.reason ?? 'incompatible'}`);
    }
  }

  // Meaningful validated numerical results
  const tamVal = report.financialOpportunity?.totalAnnualMarketSpendingUsd ?? report.tamAnnualValueUsd ?? 0;
  const samVal = report.financialOpportunity?.serviceableAnnualSpendingUsd ?? report.samAnnualValueUsd ?? 0;
  const somVal = report.financialOpportunity?.obtainableAnnualRevenueUsd ?? report.somAnnualValueUsd ?? 0;
  const totalBuyers = report.totalPotentialCustomers ?? report.tam ?? 0;
  if (!(tamVal > 0 && samVal > 0 && somVal > 0 && totalBuyers > 0)) {
    reasons.push('missing_financial_results');
  }
  if (!(report.pricingRangeUsd?.median > 0)) {
    reasons.push('missing_pricing_benchmark');
  }
  if (!(report.confidencePct > 0)) {
    reasons.push('missing_confidence');
  }
  if (!((report.demandIndex ?? Math.round(report.activeDemandIndex * 75)) > 0)) {
    reasons.push('missing_demand_index');
  }

  // Evidence / source citations required for v2+ reports
  if ((report.reportVersion ?? 1) >= 2 && !report.legacyUnverifiedUnits) {
    if (!report.financialOpportunity) {
      reasons.push('missing_financial_opportunity');
    }
    if (!Array.isArray(report.dataSources) || report.dataSources.length === 0) {
      reasons.push('missing_evidence_sources');
    }
  }

  // Strict scope matching when expectedScope is supplied
  if (expectedScope) {
    if (report.productCategoryId && report.productCategoryId !== expectedScope.productCategoryId) {
      reasons.push('category_mismatch');
    }
    if (expectedScope.marketId && report.marketId !== expectedScope.marketId) {
      reasons.push('market_scope_mismatch');
    }
    if (
      expectedScope.taxonomyScopedKey &&
      report.taxonomyScopedKey &&
      report.taxonomyScopedKey !== expectedScope.taxonomyScopedKey
    ) {
      reasons.push('taxonomy_niche_mismatch');
    }
  }

  return { valid: reasons.length === 0, reasons };
}

export interface ProjectSetupGateResult {
  unlocked: boolean;
  lifecycleState: ResearchLifecycleState;
  matchingReport: MarketResearchReport | null;
  latestValidCategoryReport: MarketResearchReport | null;
  failedReport: MarketResearchReport | null;
  scopeMismatch: boolean;
  blockingReasons: string[];
}

/**
 * Evaluates whether the Project Setup tab may be unlocked for the active category & scope.
 * Always preserves access to `latestValidCategoryReport` so completed reports never disappear.
 */
export function evaluateProjectSetupGate(params: {
  reports: MarketResearchReport[];
  activeCategory: StudioIdeaCategory | null;
  activeScope?: ResearchScopeMatcher | null;
  difficulty: DifficultyId;
}): ProjectSetupGateResult {
  const { reports, activeCategory, activeScope, difficulty } = params;
  if (!activeCategory) {
    return {
      unlocked: false,
      lifecycleState: 'not_started',
      matchingReport: null,
      latestValidCategoryReport: null,
      failedReport: null,
      scopeMismatch: false,
      blockingReasons: ['no_category_selected'],
    };
  }

  const categoryReports = reports.filter(
    (r) => !r.productCategoryId || r.productCategoryId === activeCategory
  );
  const latestValidCategoryReport =
    categoryReports.find((r) => validateResearchReportIntegrity(r, difficulty).valid) ?? null;

  const matchesActiveScope = (r: MarketResearchReport): boolean => {
    if (!activeScope) return true;
    if (activeScope.marketId && r.marketId !== activeScope.marketId) return false;
    if (
      activeScope.taxonomyScopedKey &&
      r.taxonomyScopedKey &&
      r.taxonomyScopedKey !== activeScope.taxonomyScopedKey
    ) {
      return false;
    }
    return true;
  };

  const scopedReports = categoryReports.filter(matchesActiveScope);
  const inProgress = scopedReports.find((r) => r.status === 'in_progress') ?? null;
  if (inProgress) {
    return {
      unlocked: false,
      lifecycleState: 'running',
      matchingReport: inProgress,
      latestValidCategoryReport,
      failedReport: null,
      scopeMismatch: false,
      blockingReasons: ['research_in_progress'],
    };
  }

  const completed = scopedReports.find((r) => r.status === 'completed') ?? null;
  if (completed) {
    const check = validateResearchReportIntegrity(completed, difficulty, activeScope ?? undefined);
    if (!check.valid) {
      return {
        unlocked: false,
        lifecycleState: 'failed',
        matchingReport: completed,
        latestValidCategoryReport,
        failedReport: completed,
        scopeMismatch: false,
        blockingReasons: check.reasons,
      };
    }
    const hasName = Boolean(completed.confirmedProductName?.trim());
    return {
      unlocked: hasName,
      lifecycleState: 'completed',
      matchingReport: completed,
      latestValidCategoryReport: completed,
      failedReport: null,
      scopeMismatch: false,
      blockingReasons: hasName ? [] : ['product_name_required'],
    };
  }

  const failed = scopedReports.find((r) => r.status === 'failed') ?? null;
  if (failed) {
    return {
      unlocked: false,
      lifecycleState: 'failed',
      matchingReport: failed,
      latestValidCategoryReport,
      failedReport: failed,
      scopeMismatch: false,
      blockingReasons: [failed.failureReasonEn ?? 'research_failed'],
    };
  }

  return {
    unlocked: false,
    lifecycleState: 'scope_selected',
    matchingReport: null,
    latestValidCategoryReport,
    failedReport: null,
    scopeMismatch: Boolean(latestValidCategoryReport && activeScope),
    blockingReasons: ['no_completed_report_for_scope'],
  };
}
