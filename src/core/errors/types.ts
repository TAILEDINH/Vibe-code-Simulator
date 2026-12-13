import type { Locale } from '../../i18n/types';

export type ResourceCategory =
  | 'company_cash'
  | 'development_budget'
  | 'marketing_budget'
  | 'operating_budget'
  | 'api_prepaid_credit'
  | 'model_token_quota'
  | 'academy_prerequisite'
  | 'agent_capacity'
  | 'product_state'
  | 'provider_account'
  | 'model_capability'
  | 'office_construction'
  | 'schedule'
  | 'system';

export type BudgetCategory =
  | 'company_cash'
  | 'development_project'
  | 'marketing_allocation'
  | 'operating_allocation'
  | 'api_prepaid_credit'
  | 'none';

export type ErrorSeverity = 'info' | 'warning' | 'error';

export type SuggestedResolutionAction =
  | 'adjust_development_budget'
  | 'review_upgrade_scope'
  | 'open_ai_billing'
  | 'switch_ai_account'
  | 'wait_quota_reset'
  | 'open_academy'
  | 'review_team_assignments'
  | 'adjust_marketing_budget'
  | 'open_marketing_management'
  | 'adjust_operating_budget'
  | 'open_products'
  | 'open_development'
  | 'retry'
  | 'none';

export type ValidationUnit =
  | 'usd'
  | 'tokens'
  | 'hours'
  | 'energy'
  | 'slots'
  | 'level'
  | 'reputation'
  | 'none';

/**
 * Structured, authoritative validation result produced by game domain systems.
 * UI layers read these structured fields directly rather than parsing raw error strings.
 */
export interface StructuredValidationIssue {
  code: string;
  owningSystem: string;
  resourceCategory: ResourceCategory;
  budgetCategory: BudgetCategory;
  ownerId?: string | null;
  ownerLabel?: string | null;
  entityId?: string | null;
  entityLabel?: string | null;
  requiredAmount?: number | null;
  availableAmount?: number | null;
  shortfall?: number | null;
  unit?: ValidationUnit;
  retryable: boolean;
  suggestedAction: SuggestedResolutionAction;
  severity: ErrorSeverity;
  params?: Record<string, string | number>;
  /** Developer-only diagnostic metadata (never rendered raw to players). */
  diagnostics?: Record<string, unknown>;
}

/**
 * Fully localized, human-readable message rendered in toasts, modals, panels, and chat.
 */
export interface PlayerFacingErrorMessage {
  /** Preserved internally for diagnostics/analytics; never displayed verbatim in UI. */
  code: string;
  title: string;
  reason: string;
  resolution: string;
  /** Concise combined message suitable for single-body toasts or compact alert rows. */
  fullMessage: string;
  severity: ErrorSeverity;
  suggestedAction: SuggestedResolutionAction;
  actionLabel?: string;
  secondaryAction?: SuggestedResolutionAction;
  secondaryActionLabel?: string;
  resourceCategory: ResourceCategory;
  budgetCategory: BudgetCategory;
  localizationKey: string;
  issue?: StructuredValidationIssue;
}

export interface ErrorCatalogEntry {
  code: string;
  owningSystem: string;
  actualCause: string;
  resourceCategory: ResourceCategory;
  budgetCategory: BudgetCategory;
  severity: ErrorSeverity;
  suggestedAction: SuggestedResolutionAction;
  secondaryAction?: SuggestedResolutionAction;
  localizationKey: string;
  format: (
    locale: Locale,
    issue?: Partial<StructuredValidationIssue>
  ) => {
    title: string;
    reason: string;
    resolution: string;
  };
}
