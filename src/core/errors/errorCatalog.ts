import { isVietnameseLocale } from '../../i18n/locales';
import { formatCompactTokens, formatCurrency, formatUsdCost } from '../../i18n/format';
import type { Locale } from '../../i18n/types';
import type {
  ErrorCatalogEntry,
  PlayerFacingErrorMessage,
  StructuredValidationIssue,
  SuggestedResolutionAction,
} from './types';

function fmtUsd(amount: number | null | undefined, locale: Locale): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '';
  if (amount > 0 && amount < 1) return formatUsdCost(amount, locale);
  return formatCurrency(amount, locale);
}

function fmtTokens(amount: number | null | undefined, locale: Locale): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '';
  return formatCompactTokens(Math.max(0, Math.round(amount)), locale);
}

export function getSuggestedActionLabel(
  action: SuggestedResolutionAction,
  locale: Locale
): string | undefined {
  const isVi = isVietnameseLocale(locale);
  switch (action) {
    case 'adjust_development_budget':
      return isVi ? 'Điều chỉnh Ngân sách Dự án' : 'Adjust Development Budget';
    case 'review_upgrade_scope':
      return isVi ? 'Xem lại Phạm vi Nâng cấp' : 'Review Upgrade Scope';
    case 'open_ai_billing':
      return isVi ? 'Mở Thanh toán & Tín dụng AI' : 'Open AI Billing & Credits';
    case 'switch_ai_account':
      return isVi ? 'Chọn Tài khoản AI khác' : 'Select Another AI Account';
    case 'wait_quota_reset':
      return isVi ? 'Chờ Reset Hạn mức' : 'Wait for Quota Reset';
    case 'open_academy':
      return isVi ? 'Mở Học viện Đào tạo' : 'Open Academy';
    case 'review_team_assignments':
      return isVi ? 'Xem Phân công Đội ngũ' : 'Review Team Assignments';
    case 'adjust_marketing_budget':
      return isVi ? 'Điều chỉnh Ngân sách Marketing' : 'Adjust Marketing Budget';
    case 'open_marketing_management':
      return isVi ? 'Mở Quản lý Marketing' : 'Open Marketing Management';
    case 'adjust_operating_budget':
      return isVi ? 'Điều chỉnh Ngân sách Vận hành' : 'Adjust Operating Budget';
    case 'open_products':
      return isVi ? 'Mở Danh sách Sản phẩm' : 'Open Products';
    case 'open_development':
      return isVi ? 'Mở Quản lý Dự án' : 'Open Development';
    case 'retry':
      return isVi ? 'Thử lại' : 'Try Again';
    case 'none':
    default:
      return undefined;
  }
}

/**
 * Canonical game-wide error catalog mapping every internal error code to
 * owning system, resource/budget domain, localized title/reason/resolution, and action.
 */
export const ERROR_CATALOG: Record<string, ErrorCatalogEntry> = {
  // =========================================================================
  // 1. PRODUCT DEVELOPMENT & UPGRADE BUDGET / ELIGIBILITY
  // =========================================================================
  project_budget_too_low: {
    code: 'project_budget_too_low',
    owningSystem: 'projects.preflight',
    actualCause: 'Allocated development project budget cap is lower than the estimated development workload cost.',
    resourceCategory: 'development_budget',
    budgetCategory: 'development_project',
    severity: 'warning',
    suggestedAction: 'adjust_development_budget',
    secondaryAction: 'review_upgrade_scope',
    localizationKey: 'errors.development.project_budget_too_low',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      const shortfall =
        issue?.shortfall ??
        (typeof req === 'number' && typeof avail === 'number'
          ? Math.max(0, Math.round((req - avail) * 100) / 100)
          : undefined);
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const diffStr = fmtUsd(shortfall ?? Math.max(0, req - avail), locale);
        return {
          title: isVi
            ? 'Ngân sách Dự án Phát triển chưa đủ'
            : 'Insufficient Development Project Budget',
          reason: isVi
            ? `Dự án phát triển cần ước tính ${reqStr}, nhưng ngân sách được phân bổ cho dự án này hiện chỉ là ${availStr} (thiếu ${diffStr}).`
            : `This development project requires an estimated ${reqStr}, but only ${availStr} is currently allocated to this project (shortfall: ${diffStr}).`,
          resolution: isVi
            ? `Tăng ngân sách phát triển của dự án thêm ít nhất ${diffStr}, gỡ trần ngân sách dự án hoặc thu gọn phạm vi nâng cấp.`
            : `Increase the project's development budget by at least ${diffStr}, remove the custom project budget cap, or reduce the upgrade scope.`,
        };
      }
      return {
        title: isVi ? 'Ngân sách Phát triển chưa đủ' : 'Insufficient Development Project Budget',
        reason: isVi
          ? 'Chi phí ước tính cho khối lượng phát triển vượt quá ngân sách đang phân bổ riêng cho dự án này.'
          : 'The estimated workload cost exceeds the development budget allocated to this project.',
        resolution: isVi
          ? 'Tăng ngân sách phát triển của dự án hoặc giảm phạm vi bản nâng cấp.'
          : 'Increase the project development budget or reduce the upgrade scope.',
      };
    },
  },

  development_budget_insufficient: {
    code: 'development_budget_insufficient',
    owningSystem: 'projects.preflight',
    actualCause: 'Explicitly allocated development budget does not cover project requirements.',
    resourceCategory: 'development_budget',
    budgetCategory: 'development_project',
    severity: 'warning',
    suggestedAction: 'adjust_development_budget',
    secondaryAction: 'review_upgrade_scope',
    localizationKey: 'errors.development.development_budget_insufficient',
    format: (locale, issue) => ERROR_CATALOG.project_budget_too_low.format(locale, issue),
  },

  upgrade_already_in_progress: {
    code: 'upgrade_already_in_progress',
    owningSystem: 'products.upgrade',
    actualCause: 'An active upgrade project is already running for this product.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_development',
    localizationKey: 'errors.upgrade.already_in_progress',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const label = issue?.entityLabel ? ` "${issue.entityLabel}"` : '';
      return {
        title: isVi ? 'Đang có bản nâng cấp chạy' : 'Upgrade Already In Progress',
        reason: isVi
          ? `Sản phẩm${label} hiện đã có một dự án nâng cấp đang thực thi.`
          : `Product${label} already has an active upgrade project running.`,
        resolution: isVi
          ? 'Hoàn thành hoặc hủy dự án nâng cấp hiện tại trong mục Phát triển trước khi tạo bản nâng cấp mới.'
          : 'Complete or cancel the current upgrade in Development before starting another upgrade.',
      };
    },
  },

  redundant_upgrade_no_change: {
    code: 'redundant_upgrade_no_change',
    owningSystem: 'products.upgrade',
    actualCause: 'Requested upgrade repeats the previous upgrade scope with no open bugs, no new features, and no newly learned competencies.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'review_upgrade_scope',
    secondaryAction: 'open_academy',
    localizationKey: 'errors.upgrade.redundant_no_change',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const label = issue?.entityLabel ? ` "${issue.entityLabel}"` : '';
      return {
        title: isVi ? 'Bản cập nhật chưa có thay đổi thực tế' : 'No New Improvement Selected',
        reason: isVi
          ? `Sản phẩm${label} không còn lỗi mở nào cho phạm vi này và bạn chưa thêm tính năng mới hay áp dụng kiến thức mới từ Học viện so với bản cập nhật liền trước.`
          : `Product${label} has no remaining open issues for this scope and no new features or newly learned Academy skills compared to the previous update.`,
        resolution: isVi
          ? 'Chọn hạng mục cải tiến khác, thêm tính năng mới hoặc học thêm bài học mới trong Học viện AI trước khi cập nhật.'
          : 'Select a different improvement focus, add a new feature, or complete a new Academy lesson before releasing another update.',
      };
    },
  },

  product_archived_cannot_upgrade: {
    code: 'product_archived_cannot_upgrade',
    owningSystem: 'products.upgrade',
    actualCause: 'Archived products cannot receive version upgrades.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_products',
    localizationKey: 'errors.upgrade.product_archived',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const label = issue?.entityLabel ? ` "${issue.entityLabel}"` : '';
      return {
        title: isVi ? 'Sản phẩm đã lưu trữ' : 'Product Is Archived',
        reason: isVi
          ? `Sản phẩm${label} đang ở trạng thái lưu trữ nên không thể nâng cấp phiên bản.`
          : `Product${label} is archived and cannot be upgraded.`,
        resolution: isVi
          ? 'Chọn một sản phẩm đang hoạt động để nâng cấp.'
          : 'Select an active product to upgrade.',
      };
    },
  },

  academy_prerequisite_incomplete: {
    code: 'academy_prerequisite_incomplete',
    owningSystem: 'academy.prerequisites',
    actualCause: 'A required Academy lesson or course has not been completed yet.',
    resourceCategory: 'academy_prerequisite',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_academy',
    localizationKey: 'errors.academy.prerequisite_incomplete',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const courseName = String(
        issue?.entityLabel ?? issue?.params?.courseName ?? (isVi ? 'khóa học yêu cầu' : 'required course')
      );
      return {
        title: isVi ? 'Chưa hoàn thành Đào tạo bắt buộc' : 'Required Training Not Completed',
        reason: isVi
          ? `Bản nâng cấp này yêu cầu bạn hoàn thành bài học "${courseName}" trước.`
          : `This upgrade requires you to complete the "${courseName}" lesson first.`,
        resolution: isVi
          ? 'Mở Học viện Đào tạo, hoàn thành bài học bắt buộc rồi quay lại tiếp tục.'
          : 'Open the Academy, finish the required lesson, and then continue your upgrade.',
      };
    },
  },

  skill_level_required: {
    code: 'skill_level_required',
    owningSystem: 'academy.skills',
    actualCause: 'Required technical or product skill level has not been reached.',
    resourceCategory: 'academy_prerequisite',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_academy',
    localizationKey: 'errors.academy.skill_level_required',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const skillName = String(issue?.entityLabel ?? issue?.params?.skillName ?? 'Skill');
      const req = issue?.requiredAmount ?? 1;
      const avail = issue?.availableAmount ?? 0;
      return {
        title: isVi ? 'Chưa đạt cấp Kỹ năng yêu cầu' : 'Required Skill Level Not Reached',
        reason: isVi
          ? `Yêu cầu kỹ năng ${skillName} cấp ${req}, hiện bạn đang ở cấp ${avail}.`
          : `Requires ${skillName} Lv.${req}, but your current level is Lv.${avail}.`,
        resolution: isVi
          ? 'Học thêm khóa học tại Học viện hoặc hoàn thành các dự án nhỏ để tăng cấp kỹ năng.'
          : 'Complete Academy lessons or studio tasks to raise this skill level.',
      };
    },
  },

  max_concurrent_projects_reached: {
    code: 'max_concurrent_projects_reached',
    owningSystem: 'projects.capacity',
    actualCause: 'All concurrent studio project slots for the current workspace stage are occupied.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'review_team_assignments',
    localizationKey: 'errors.development.max_concurrent_projects_reached',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const active = issue?.availableAmount;
      const max = issue?.requiredAmount;
      const stageName = issue?.ownerLabel;
      return {
        title: isVi ? 'Đội ngũ Phát triển đang kín lịch' : 'Development Team Unavailable',
        reason:
          typeof active === 'number' && typeof max === 'number'
            ? isVi
              ? `Không gian hiện tại${stageName ? ` (${stageName})` : ''} chỉ hỗ trợ tối đa ${max} dự án song song (đang chạy ${active}/${max}).`
              : `Your current workspace${stageName ? ` (${stageName})` : ''} supports up to ${max} concurrent projects (${active}/${max} active).`
            : isVi
            ? 'Tất cả vị trí dự án phát triển song song hiện đang được sử dụng bởi các tác vụ khác.'
            : 'The required development resources are currently assigned to other active projects.',
        resolution: isVi
          ? 'Chờ một dự án hiện tại hoàn thành hoặc nâng cấp không gian làm việc để mở thêm sức chứa.'
          : 'Finish an active project or expand your studio workspace to add more development capacity.',
      };
    },
  },

  no_agents_assigned: {
    code: 'no_agents_assigned',
    owningSystem: 'projects.preflight',
    actualCause: 'No AI development agent roles are selected for the project.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'review_team_assignments',
    localizationKey: 'errors.development.no_agents_assigned',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Chưa phân công Agent phát triển' : 'No Development Agents Assigned',
        reason: isVi
          ? 'Dự án chưa có vai trò AI Agent nào được chọn để thực hiện công việc.'
          : 'No AI agent roles are currently assigned to execute this project.',
        resolution: isVi
          ? 'Chọn ít nhất một vai trò Agent (ví dụ: Planner, Coder, QA) trước khi khởi chạy.'
          : 'Assign at least one agent role (such as Planner, Coder, or QA) before launching.',
      };
    },
  },

  account_concurrency_saturated: {
    code: 'account_concurrency_saturated',
    owningSystem: 'projects.preflight',
    actualCause: 'Selected Provider account has reached its concurrent project execution limit.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    secondaryAction: 'review_team_assignments',
    localizationKey: 'errors.ai.account_concurrency_saturated',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const acct = issue?.ownerLabel ? ` "${issue.ownerLabel}"` : '';
      return {
        title: isVi ? 'Tài khoản AI đang quá tải song song' : 'Account Concurrency Capacity Full',
        reason: isVi
          ? `Tài khoản AI${acct} đang chạy tối đa số luồng dự án song song cho phép.`
          : `The selected AI account${acct} is currently running at its maximum concurrent project limit.`,
        resolution: isVi
          ? 'Chờ một dự án trên tài khoản này hoàn tất hoặc chuyển sang một tài khoản AI khác còn trống.'
          : 'Wait for a running project on this account to finish, or select another available AI account.',
      };
    },
  },

  project_not_found: {
    code: 'project_not_found',
    owningSystem: 'projects.orchestrator',
    actualCause: 'Referenced project ID does not exist in state.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_development',
    localizationKey: 'errors.projects.not_found',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Không tìm thấy Dự án' : 'Project Not Found',
        reason: isVi
          ? 'Dự án bạn chọn không còn tồn tại trong danh sách hoạt động.'
          : 'The requested project could not be found in your studio workspace.',
        resolution: isVi
          ? 'Mở danh sách Dự án để chọn một dự án hợp lệ.'
          : 'Open the Development panel to select an active project.',
      };
    },
  },

  project_not_paused: {
    code: 'project_not_paused',
    owningSystem: 'projects.orchestrator',
    actualCause: 'Action only applies to a project that is currently paused waiting for resources.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.projects.not_paused',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Dự án không ở trạng thái tạm dừng' : 'Project Is Not Paused',
        reason: isVi
          ? 'Dự án này hiện đang tiếp tục chạy hoặc đã hoàn tất nên không cần đặt chế độ chờ reset.'
          : 'This project is already active or completed and does not need to wait for a quota reset.',
        resolution: isVi
          ? 'Theo dõi tiến độ trực tiếp trong bảng Dự án.'
          : 'Track live progress directly in the Development panel.',
      };
    },
  },

  project_not_completed: {
    code: 'project_not_completed',
    owningSystem: 'products.registry',
    actualCause: 'Product cannot be registered before its project finishes all required stages.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_development',
    localizationKey: 'errors.projects.not_completed',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Dự án chưa hoàn thành' : 'Project Not Completed Yet',
        reason: isVi
          ? 'Sản phẩm chỉ có thể bàn giao sau khi toàn bộ giai đoạn phát triển hoàn tất.'
          : 'A product can only be delivered once all development stages are finished.',
        resolution: isVi
          ? 'Hoàn tất các bước phát triển và nghiệm thu còn lại.'
          : 'Finish the remaining development and review stages first.',
      };
    },
  },

  no_active_gate: {
    code: 'no_active_gate',
    owningSystem: 'projects.orchestrator',
    actualCause: 'No human-in-the-loop approval gate is currently waiting for a decision.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.projects.no_active_gate',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Không có Cổng phê duyệt đang chờ' : 'No Pending Approval Gate',
        reason: isVi
          ? 'Cổng quyết định này đã được xử lý hoặc dự án đang chạy sang giai đoạn tiếp theo.'
          : 'This review gate has already been resolved or the project has moved on.',
        resolution: isVi
          ? 'Không cần thao tác thêm; dự án sẽ tiếp tục theo tiến trình hiện tại.'
          : 'No further action is needed; continue monitoring the project workflow.',
      };
    },
  },

  qa_failed_blocking_delivery: {
    code: 'qa_failed_blocking_delivery',
    owningSystem: 'projects.qa',
    actualCause: 'Critical QA defects remain unresolved and block product release.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_development',
    localizationKey: 'errors.projects.qa_failed_blocking_delivery',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Kiểm thử QA chưa đạt yêu cầu bàn giao' : 'QA Issues Block Release',
        reason: isVi
          ? 'Sản phẩm vẫn còn lỗi nghiêm trọng chưa vượt qua kiểm thử QA nên chưa thể bàn giao.'
          : 'Blocking QA defects remain unresolved, preventing final delivery.',
        resolution: isVi
          ? 'Chọn chạy lại vòng sửa lỗi QA trước khi nghiệm thu bàn giao.'
          : 'Run a QA revision pass to resolve the blocking issues before shipping.',
      };
    },
  },

  // =========================================================================
  // 2. MARKETING & PRODUCT OPERATIONS BUDGETS (STRICTLY SEPARATED)
  // =========================================================================
  not_enough_budget_for_marketing: {
    code: 'not_enough_budget_for_marketing',
    owningSystem: 'marketing.campaigns',
    actualCause: 'Allocated marketing budget cannot cover the campaign planned spending.',
    resourceCategory: 'marketing_budget',
    budgetCategory: 'marketing_allocation',
    severity: 'warning',
    suggestedAction: 'adjust_marketing_budget',
    secondaryAction: 'open_marketing_management',
    localizationKey: 'errors.marketing.budget_insufficient',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const camp = issue?.entityLabel ? `"${issue.entityLabel}" ` : '';
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      const shortfall =
        issue?.shortfall ??
        (typeof req === 'number' && typeof avail === 'number'
          ? Math.max(0, Math.round((req - avail) * 100) / 100)
          : undefined);
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const diffStr = fmtUsd(shortfall ?? Math.max(0, req - avail), locale);
        return {
          title: isVi ? 'Ngân sách Marketing không đủ' : 'Marketing Budget Is Insufficient',
          reason: isVi
            ? `Chiến dịch ${camp}cần ${reqStr}, nhưng ngân sách marketing còn lại chỉ có ${availStr} (thiếu ${diffStr}).`
            : `Campaign ${camp}requires ${reqStr}, but only ${availStr} remains in the marketing allocation (shortfall: ${diffStr}).`,
          resolution: isVi
            ? `Tăng ngân sách marketing thêm ít nhất ${diffStr} hoặc giảm mức chi dự kiến của chiến dịch.`
            : `Increase the marketing budget by at least ${diffStr} or reduce the campaign's planned spending.`,
        };
      }
      return {
        title: isVi ? 'Ngân sách Marketing không đủ' : 'Marketing Budget Is Insufficient',
        reason: isVi
          ? `Chiến dịch ${camp}vượt quá phần ngân sách marketing còn lại.`
          : `Campaign ${camp}exceeds the remaining marketing budget allocation.`,
        resolution: isVi
          ? 'Tăng hạn mức ngân sách marketing trong mục Quản lý Marketing hoặc thu nhỏ quy mô chiến dịch.'
          : 'Increase your marketing allocation in Marketing Management or lower the campaign budget.',
      };
    },
  },

  monthly_marketing_limit_exceeded: {
    code: 'monthly_marketing_limit_exceeded',
    owningSystem: 'operations.marketing_budget',
    actualCause: 'Monthly marketing spending allocation has been reached or cannot cover this campaign.',
    resourceCategory: 'marketing_budget',
    budgetCategory: 'marketing_allocation',
    severity: 'warning',
    suggestedAction: 'adjust_marketing_budget',
    secondaryAction: 'open_marketing_management',
    localizationKey: 'errors.marketing.monthly_limit_exceeded',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const camp = issue?.entityLabel ? `"${issue.entityLabel}" ` : '';
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      const shortfall =
        issue?.shortfall ??
        (typeof req === 'number' && typeof avail === 'number'
          ? Math.max(0, Math.round((req - avail) * 100) / 100)
          : undefined);
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const diffStr = fmtUsd(shortfall ?? Math.max(0, req - avail), locale);
        return {
          title: isVi ? 'Ngân sách Marketing tháng không đủ' : 'Marketing Budget Is Insufficient',
          reason: isVi
            ? `Chiến dịch ${camp}cần ${reqStr}, nhưng hạn mức marketing tháng còn lại chỉ có ${availStr} (thiếu ${diffStr}).`
            : `Campaign ${camp}needs ${reqStr}, but only ${availStr} remains in the monthly marketing allocation (shortfall: ${diffStr}).`,
          resolution: isVi
            ? `Tăng Giới hạn Marketing/Tháng thêm ít nhất ${diffStr} trong cấu hình Ngân sách Vận hành, hoặc chờ sang tháng mới.`
            : `Increase the Monthly Marketing Limit by at least ${diffStr} in Operations Budgets, or wait for next month's budget reset.`,
        };
      }
      return {
        title: isVi ? 'Ngân sách Marketing tháng đã hết' : 'Monthly Marketing Allocation Reached',
        reason: isVi
          ? `Chiến dịch ${camp}tạm dừng vì hạn mức chi tiêu marketing hàng tháng đã hết.`
          : `Campaign ${camp}is paused because the monthly marketing allocation has been used up.`,
        resolution: isVi
          ? 'Tăng Giới hạn Marketing/Tháng trong phần Ngân sách & Tự chủ hoặc chờ chu kỳ tháng tiếp theo.'
          : 'Raise the Monthly Marketing Limit in Budgets & Mode or wait for the next monthly cycle.',
      };
    },
  },

  per_campaign_limit_exceeded: {
    code: 'per_campaign_limit_exceeded',
    owningSystem: 'operations.marketing_budget',
    actualCause: 'Single campaign cost exceeds the configured per-campaign spending cap.',
    resourceCategory: 'marketing_budget',
    budgetCategory: 'marketing_allocation',
    severity: 'warning',
    suggestedAction: 'adjust_marketing_budget',
    localizationKey: 'errors.marketing.per_campaign_limit_exceeded',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const camp = issue?.entityLabel ? `"${issue.entityLabel}" ` : '';
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const diffStr = fmtUsd(Math.max(0, req - avail), locale);
        return {
          title: isVi ? 'Vượt Trần chi tiêu mỗi Chiến dịch' : 'Campaign Spending Limit Reached',
          reason: isVi
            ? `Chiến dịch ${camp}cần ${reqStr}, vượt trần tối đa cho mỗi chiến dịch là ${availStr} (chênh ${diffStr}).`
            : `Campaign ${camp}requires ${reqStr}, which exceeds the approved per-campaign limit of ${availStr} (by ${diffStr}).`,
          resolution: isVi
            ? `Nâng Trần mỗi Chiến dịch lên ít nhất ${reqStr} hoặc dừng chiến dịch này.`
            : `Increase the Per-Campaign Limit to at least ${reqStr} or cancel this campaign.`,
        };
      }
      return {
        title: isVi ? 'Đã chạm Giới hạn Chi tiêu Chiến dịch' : 'Campaign Spending Limit Reached',
        reason: isVi
          ? `Chiến dịch ${camp}vượt giới hạn chi tiêu tối đa được duyệt cho một chiến dịch.`
          : `This campaign exceeds the approved per-campaign spending limit.`,
        resolution: isVi
          ? 'Tăng Trần mỗi Chiến dịch trong phần Ngân sách hoặc kết thúc chiến dịch.'
          : 'Increase the per-campaign budget limit or end the campaign.',
      };
    },
  },

  campaign_spending_limit_reached: {
    code: 'campaign_spending_limit_reached',
    owningSystem: 'marketing.campaigns',
    actualCause: 'Campaign has used its approved spending limit.',
    resourceCategory: 'marketing_budget',
    budgetCategory: 'marketing_allocation',
    severity: 'warning',
    suggestedAction: 'adjust_marketing_budget',
    localizationKey: 'errors.marketing.campaign_spending_limit_reached',
    format: (locale, issue) => ERROR_CATALOG.per_campaign_limit_exceeded.format(locale, issue),
  },

  daily_ops_budget_exceeded: {
    code: 'daily_ops_budget_exceeded',
    owningSystem: 'operations.operating_budget',
    actualCause: 'Daily operating spending limit for this product operations team has been reached.',
    resourceCategory: 'operating_budget',
    budgetCategory: 'operating_allocation',
    severity: 'warning',
    suggestedAction: 'adjust_operating_budget',
    localizationKey: 'errors.operations.daily_budget_exceeded',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const diffStr = fmtUsd(Math.max(0, req - avail), locale);
        return {
          title: isVi ? 'Vượt Ngân sách Vận hành trong ngày' : 'Daily Operating Budget Reached',
          reason: isVi
            ? `Tác vụ vận hành cần ${reqStr}, nhưng ngân sách vận hành trong ngày chỉ còn ${availStr} (thiếu ${diffStr}).`
            : `This operational task requires ${reqStr}, but only ${availStr} remains in today's operating budget (shortfall: ${diffStr}).`,
          resolution: isVi
            ? `Tăng Trần Ngân sách Ngày thêm ít nhất ${diffStr} hoặc chờ qua ngày mới để tự động làm mới.`
            : `Increase the Daily Operating Cap by at least ${diffStr} or wait for tomorrow's daily reset.`,
        };
      }
      return {
        title: isVi ? 'Hết Ngân sách Vận hành trong ngày' : 'Daily Operating Budget Reached',
        reason: isVi
          ? 'Đội vận hành đã sử dụng hết hạn mức chi tiêu cho phép trong ngày hôm nay.'
          : 'The operations team has used its approved operating spending limit for today.',
        resolution: isVi
          ? 'Tăng Trần Ngân sách Ngày trong mục Ngân sách & Tự chủ hoặc chờ ngày tiếp theo.'
          : 'Increase the Daily Operating Cap in Budgets & Mode or wait until tomorrow.',
      };
    },
  },

  monthly_ops_budget_exceeded: {
    code: 'monthly_ops_budget_exceeded',
    owningSystem: 'operations.operating_budget',
    actualCause: 'Monthly operating spending cap for this product operations team has been reached.',
    resourceCategory: 'operating_budget',
    budgetCategory: 'operating_allocation',
    severity: 'warning',
    suggestedAction: 'adjust_operating_budget',
    localizationKey: 'errors.operations.monthly_budget_exceeded',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const diffStr = fmtUsd(Math.max(0, req - avail), locale);
        return {
          title: isVi ? 'Vượt Ngân sách Vận hành tháng' : 'Monthly Operating Budget Reached',
          reason: isVi
            ? `Tác vụ vận hành cần ${reqStr}, nhưng ngân sách vận hành tháng chỉ còn ${availStr} (thiếu ${diffStr}).`
            : `This operational task requires ${reqStr}, but only ${availStr} remains in the monthly operating budget (shortfall: ${diffStr}).`,
          resolution: isVi
            ? `Tăng Trần Ngân sách Tháng thêm ít nhất ${diffStr} hoặc chờ chu kỳ tháng mới.`
            : `Raise the Monthly Operating Cap by at least ${diffStr} or wait for next month's reset.`,
        };
      }
      return {
        title: isVi ? 'Hết Ngân sách Vận hành tháng' : 'Monthly Operating Budget Reached',
        reason: isVi
          ? 'Đội vận hành đã sử dụng hết hạn mức chi tiêu vận hành trong tháng này.'
          : 'The operations team has reached its monthly operating budget limit.',
        resolution: isVi
          ? 'Tăng Trần Ngân sách Tháng trong phần Ngân sách & Tự chủ hoặc chờ sang tháng mới.'
          : 'Raise the Monthly Operating Cap in Budgets & Mode or wait for next month.',
      };
    },
  },

  monthly_ai_limit_exceeded: {
    code: 'monthly_ai_limit_exceeded',
    owningSystem: 'operations.operating_budget',
    actualCause: 'Monthly AI operating spend cap for this product operations team has been reached.',
    resourceCategory: 'operating_budget',
    budgetCategory: 'operating_allocation',
    severity: 'warning',
    suggestedAction: 'adjust_operating_budget',
    localizationKey: 'errors.operations.monthly_ai_limit_exceeded',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const diffStr = fmtUsd(Math.max(0, req - avail), locale);
        return {
          title: isVi ? 'Chạm Trần Chi phí AI Vận hành' : 'Monthly Operations AI Limit Reached',
          reason: isVi
            ? `Tác vụ cần ${reqStr} chi phí AI vận hành, nhưng hạn mức AI tháng còn lại chỉ có ${availStr} (thiếu ${diffStr}).`
            : `This task needs ${reqStr} in operations AI spend, but only ${availStr} remains in the monthly AI limit (shortfall: ${diffStr}).`,
          resolution: isVi
            ? `Tăng Giới hạn AI/Tháng của Đội Vận hành hoặc chuyển sang gói thuê bao cố định.`
            : `Raise the Operations Monthly AI Limit or switch to a fixed monthly subscription plan.`,
        };
      }
      return {
        title: isVi ? 'Chạm Trần Chi phí AI Vận hành' : 'Monthly Operations AI Limit Reached',
        reason: isVi
          ? 'Chi phí AI của đội vận hành trong tháng này đã chạm giới hạn cài đặt.'
          : 'Monthly AI spending for this operations team has reached its configured cap.',
        resolution: isVi
          ? 'Tăng Giới hạn AI/Tháng trong cấu hình Ngân sách Vận hành.'
          : 'Increase the Monthly AI Limit in Operations Budgets.',
      };
    },
  },

  emergency_reserve_protected: {
    code: 'emergency_reserve_protected',
    owningSystem: 'operations.cash_guard',
    actualCause: 'Spending this amount would drop Company Cash below the configured emergency reserve floor.',
    resourceCategory: 'company_cash',
    budgetCategory: 'company_cash',
    severity: 'warning',
    suggestedAction: 'adjust_operating_budget',
    localizationKey: 'errors.finance.emergency_reserve_protected',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      const reserve = typeof issue?.params?.reserveUsd === 'number' ? issue.params.reserveUsd : undefined;
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const resStr = reserve !== undefined ? fmtUsd(reserve, locale) : '';
        return {
          title: isVi ? 'Đang bảo vệ Quỹ Dự phòng Tiền mặt' : 'Company Emergency Reserve Protected',
          reason: isVi
            ? `Khoản chi ${reqStr} sẽ làm tiền mặt khả dụng (${availStr} phía trên Quỹ Dự phòng${resStr ? ` ${resStr}` : ''}) xuống dưới mức an toàn.`
            : `Spending ${reqStr} would reduce Company Cash below your protected Emergency Reserve${resStr ? ` (${resStr})` : ''} (spendable above reserve: ${availStr}).`,
          resolution: isVi
            ? 'Tạo thêm doanh thu/tiền mặt công ty hoặc giảm mức Quỹ Dự phòng trong cài đặt Ngân sách.'
            : 'Earn more Company Cash or lower the Emergency Reserve threshold in Budgets & Mode.',
        };
      }
      return {
        title: isVi ? 'Đang bảo vệ Quỹ Dự phòng' : 'Emergency Reserve Protected',
        reason: isVi
          ? 'Khoản chi này sẽ kéo số dư tiền mặt công ty xuống dưới mức Quỹ Dự phòng an toàn.'
          : 'This payment is paused to keep Company Cash above your configured Emergency Reserve.',
        resolution: isVi
          ? 'Bổ sung tiền mặt công ty hoặc điều chỉnh mức Quỹ Dự phòng.'
          : 'Increase Company Cash or adjust the Emergency Reserve setting.',
      };
    },
  },

  insufficient_studio_funds: {
    code: 'insufficient_studio_funds',
    owningSystem: 'finance.cash',
    actualCause: 'Company Cash balance is lower than the required payment.',
    resourceCategory: 'company_cash',
    budgetCategory: 'company_cash',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.finance.insufficient_company_cash',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const diffStr = fmtUsd(Math.max(0, req - avail), locale);
        return {
          title: isVi ? 'Tiền mặt Công ty không đủ' : 'Insufficient Company Cash',
          reason: isVi
            ? `Thao tác này cần thanh toán ${reqStr}, nhưng Tiền mặt Công ty hiện chỉ có ${availStr} (thiếu ${diffStr}).`
            : `This payment requires ${reqStr}, but your Company Cash balance is only ${availStr} (shortfall: ${diffStr}).`,
          resolution: isVi
            ? `Kiếm thêm ít nhất ${diffStr} từ hợp đồng, công việc hoặc doanh thu sản phẩm rồi thử lại.`
            : `Earn at least ${diffStr} from jobs, contracts, or product revenue before retrying.`,
        };
      }
      return {
        title: isVi ? 'Tiền mặt Công ty không đủ' : 'Insufficient Company Cash',
        reason: isVi
          ? 'Số dư Tiền mặt Công ty hiện tại không đủ để thanh toán chi phí này.'
          : 'Your current Company Cash balance cannot cover this expense.',
        resolution: isVi
          ? 'Kiếm thêm tiền mặt từ công việc hoặc doanh thu sản phẩm trước khi thực hiện.'
          : 'Build up Company Cash from jobs or product sales before retrying.',
      };
    },
  },

  campaign_already_running: {
    code: 'campaign_already_running',
    owningSystem: 'marketing.campaigns',
    actualCause: 'Same campaign type is already active on this product.',
    resourceCategory: 'marketing_budget',
    budgetCategory: 'marketing_allocation',
    severity: 'info',
    suggestedAction: 'open_marketing_management',
    localizationKey: 'errors.marketing.already_running',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Chiến dịch đang chạy' : 'Campaign Already Running',
        reason: isVi
          ? 'Loại chiến dịch marketing này hiện đã đang chạy trên sản phẩm.'
          : 'This campaign type is already running for this product.',
        resolution: isVi
          ? 'Chờ chiến dịch hiện tại kết thúc hoặc chọn một kênh marketing khác.'
          : 'Wait for the active campaign to finish or pick a different marketing channel.',
      };
    },
  },

  marketing_capacity_reached: {
    code: 'marketing_capacity_reached',
    owningSystem: 'marketing.capacity',
    actualCause: 'All parallel marketing campaign slots are currently occupied.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_marketing_management',
    localizationKey: 'errors.marketing.capacity_reached',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const cur = issue?.availableAmount;
      const max = issue?.requiredAmount;
      return {
        title: isVi ? 'Đã kín suất Chiến dịch Marketing' : 'Marketing Campaign Capacity Full',
        reason:
          typeof cur === 'number' && typeof max === 'number'
            ? isVi
              ? `Đang chạy tối đa ${cur}/${max} chiến dịch marketing song song.`
              : `All ${cur}/${max} parallel marketing campaign slots are currently in use.`
            : isVi
            ? 'Đã đạt giới hạn số chiến dịch marketing chạy song song.'
            : 'Parallel marketing campaign capacity has been reached.',
        resolution: isVi
          ? 'Chờ một chiến dịch hoàn thành hoặc mở rộng đội ngũ / gói AI để tăng suất song song.'
          : 'Wait for a running campaign to finish or expand AI plans/capacity for more parallel slots.',
      };
    },
  },

  requires_manual_approval: {
    code: 'requires_manual_approval',
    owningSystem: 'operations.autonomy',
    actualCause: 'Manual autonomy mode requires Founder approval before running this task.',
    resourceCategory: 'schedule',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'open_marketing_management',
    localizationKey: 'errors.operations.requires_manual_approval',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Chờ phê duyệt Thủ công' : 'Awaiting Manual Approval',
        reason: isVi
          ? 'Đội vận hành đang ở chế độ Thủ công nên mọi tác vụ cần bạn phê duyệt trước khi chạy.'
          : 'Operations are in Manual mode, so this task is waiting for your approval.',
        resolution: isVi
          ? 'Nhấn Phê duyệt tác vụ này hoặc chuyển chế độ tự chủ sang Duyệt cổng / Tự chủ.'
          : 'Approve this task directly or switch autonomy to Approval-Based or Autonomous.',
      };
    },
  },

  requires_approval_based_approval: {
    code: 'requires_approval_based_approval',
    owningSystem: 'operations.autonomy',
    actualCause: 'Approval-based autonomy mode gates publishing, budget spend, pricing, and upgrades.',
    resourceCategory: 'schedule',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'open_marketing_management',
    localizationKey: 'errors.operations.requires_gated_approval',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Chờ duyệt xuất bản / chi tiêu' : 'Awaiting Publication or Spend Approval',
        reason: isVi
          ? 'Tác vụ này có chi tiêu ngân sách hoặc xuất bản ra ngoài nên cần bạn xác nhận theo chế độ Duyệt cổng.'
          : 'This task involves external publishing or budget spend and requires your confirmation.',
        resolution: isVi
          ? 'Nhấn Phê duyệt để cho phép chạy hoặc Từ chối nếu chưa phù hợp.'
          : 'Click Approve to authorize execution or Reject to skip it.',
      };
    },
  },

  operations_team_already_exists: {
    code: 'operations_team_already_exists',
    owningSystem: 'operations.team',
    actualCause: 'Product already has an active operations team.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'open_products',
    localizationKey: 'errors.operations.team_exists',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Đội Vận hành đã tồn tại' : 'Operations Team Already Active',
        reason: isVi
          ? 'Sản phẩm này đã được kích hoạt một Đội Vận hành AI.'
          : 'This product already has an AI Operations Team configured.',
        resolution: isVi
          ? 'Chỉnh sửa ngân sách hoặc bật/tắt vai trò ngay trên bảng Vận hành hiện có.'
          : 'Adjust budgets or agent roles directly in the existing Operations panel.',
      };
    },
  },

  operations_team_not_found: {
    code: 'operations_team_not_found',
    owningSystem: 'operations.team',
    actualCause: 'Referenced operations team does not exist.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_products',
    localizationKey: 'errors.operations.team_not_found',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Không tìm thấy Đội Vận hành' : 'Operations Team Not Found',
        reason: isVi
          ? 'Đội Vận hành được chọn chưa được kích hoạt hoặc không tồn tại.'
          : 'The selected Operations Team could not be found.',
        resolution: isVi
          ? 'Mở sản phẩm và thiết lập Đội Vận hành AI trước.'
          : 'Open the product and set up an AI Operations Team first.',
      };
    },
  },

  ops_task_not_found: {
    code: 'ops_task_not_found',
    owningSystem: 'operations.tasks',
    actualCause: 'Referenced operational task no longer exists.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.operations.task_not_found',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Không tìm thấy Tác vụ Vận hành' : 'Operational Task Not Found',
        reason: isVi
          ? 'Tác vụ này đã hoàn tất hoặc không còn nằm trong hàng đợi.'
          : 'This operational task is no longer in the queue.',
        resolution: isVi
          ? 'Làm mới bảng Vận hành để xem danh sách tác vụ mới nhất.'
          : 'Check the Operations task board for the latest tasks.',
      };
    },
  },

  product_not_found: {
    code: 'product_not_found',
    owningSystem: 'products.registry',
    actualCause: 'Referenced product ID was not found in Product Registry.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_products',
    localizationKey: 'errors.products.not_found',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Không tìm thấy Sản phẩm' : 'Product Not Found',
        reason: isVi
          ? 'Sản phẩm được yêu cầu không tồn tại trong danh bạ Sản phẩm.'
          : 'The selected product could not be found in your Product Registry.',
        resolution: isVi
          ? 'Quay lại danh sách Sản phẩm và chọn lại.'
          : 'Return to My Products and choose an available product.',
      };
    },
  },

  product_unavailable: {
    code: 'product_unavailable',
    owningSystem: 'products.registry',
    actualCause: 'Product is missing or archived and cannot be operated on.',
    resourceCategory: 'product_state',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_products',
    localizationKey: 'errors.products.unavailable',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Sản phẩm không khả dụng' : 'Product Unavailable',
        reason: isVi
          ? 'Sản phẩm này đã được lưu trữ hoặc chưa sẵn sàng vận hành.'
          : 'This product is archived or unavailable for this operation.',
        resolution: isVi
          ? 'Chọn một sản phẩm đang hoạt động trong danh sách Sản phẩm.'
          : 'Choose an active product from My Products.',
      };
    },
  },

  // =========================================================================
  // 3. PROVIDER ACCOUNT, API PREPAID CREDIT & MODEL TOKEN QUOTA
  // =========================================================================
  insufficient_prepaid_credits: {
    code: 'insufficient_prepaid_credits',
    owningSystem: 'ai.billing',
    actualCause: 'Pay-As-You-Go Provider account has insufficient verified API prepaid credit balance.',
    resourceCategory: 'api_prepaid_credit',
    budgetCategory: 'api_prepaid_credit',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.insufficient_prepaid_credits',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const acct = issue?.ownerLabel ? `"${issue.ownerLabel}" ` : '';
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const diffStr = fmtUsd(Math.max(0, req - avail), locale);
        return {
          title: isVi ? 'Tín dụng API chưa đủ' : 'API Credit Is Insufficient',
          reason: isVi
            ? `Tài khoản Provider ${acct}hiện có ${availStr} tín dụng API trả trước khả dụng, nhưng khối lượng ước tính cần khoảng ${reqStr} (thiếu ${diffStr}).`
            : `Provider account ${acct}has ${availStr} in verified API prepaid credit available, but the estimated workload requires about ${reqStr} (shortfall: ${diffStr}).`,
          resolution: isVi
            ? `Nạp thêm ít nhất ${diffStr} tín dụng API cho tài khoản ${acct}trong mục Thanh toán AI, hoặc chọn một tài khoản AI khác đủ số dư.`
            : `Add at least ${diffStr} in prepaid credit to account ${acct}in AI Billing, or select another eligible AI account.`,
        };
      }
      return {
        title: isVi ? 'Tín dụng API chưa đủ' : 'API Credit Is Insufficient',
        reason: isVi
          ? `Tài khoản Provider ${acct}không còn đủ tín dụng API trả trước đã xác minh cho khối lượng phát triển dự kiến.`
          : `The selected Provider account ${acct}does not have enough verified API prepaid credit for the estimated workload.`,
        resolution: isVi
          ? 'Kiểm tra số dư thanh toán của tài khoản này, nạp thêm tín dụng API hoặc chọn một tài khoản hợp lệ khác.'
          : 'Check this account’s billing status, top up API prepaid credits, or switch to another eligible account.',
      };
    },
  },

  budget_limit_exceeded: {
    code: 'budget_limit_exceeded',
    owningSystem: 'ai.billing',
    actualCause: 'Provider account monthly API spending cap has been reached.',
    resourceCategory: 'api_prepaid_credit',
    budgetCategory: 'api_prepaid_credit',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.monthly_spending_cap_reached',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const acct = issue?.ownerLabel ? `"${issue.ownerLabel}" ` : '';
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        return {
          title: isVi ? 'Đã chạm Trần Chi tiêu API tháng' : 'API Account Spending Cap Reached',
          reason: isVi
            ? `Tài khoản ${acct}chỉ còn ${availStr} trong Trần chi tiêu tháng (ước tính cần ${reqStr}). Tín dụng trả trước sẽ bị khóa chi cho tới khi nâng trần.`
            : `Account ${acct}has only ${availStr} left under its Monthly Spending Cap (estimated need: ${reqStr}). Prepaid credits cannot be spent until the cap is raised.`,
          resolution: isVi
            ? 'Nâng hoặc gỡ Trần chi tiêu tháng của tài khoản này trong Thanh toán AI, hoặc chọn tài khoản khác.'
            : 'Raise or remove this account’s Monthly Spending Cap in AI Billing, or select another account.',
        };
      }
      return {
        title: isVi ? 'Đã chạm Trần Chi tiêu API tháng' : 'API Account Spending Cap Reached',
        reason: isVi
          ? `Tài khoản Provider ${acct}đã chạm Trần chi tiêu API hàng tháng được cấu hình.`
          : `The selected Provider account ${acct}has reached its configured Monthly Spending Cap.`,
        resolution: isVi
          ? 'Nâng hoặc gỡ Trần chi tiêu hàng tháng trong mục Thanh toán AI, hoặc chọn tài khoản khác.'
          : 'Raise or remove the Monthly Spending Cap in AI Billing, or switch to another account.',
      };
    },
  },

  monthly_spending_cap_reached: {
    code: 'monthly_spending_cap_reached',
    owningSystem: 'ai.billing',
    actualCause: 'Provider account monthly spending cap is blocking further API usage.',
    resourceCategory: 'api_prepaid_credit',
    budgetCategory: 'api_prepaid_credit',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.monthly_spending_cap_reached',
    format: (locale, issue) => ERROR_CATALOG.budget_limit_exceeded.format(locale, issue),
  },

  spending_budget_exhausted: {
    code: 'spending_budget_exhausted',
    owningSystem: 'ai.billing',
    actualCause: 'Provider account spending cap has been exhausted.',
    resourceCategory: 'api_prepaid_credit',
    budgetCategory: 'api_prepaid_credit',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.monthly_spending_cap_reached',
    format: (locale, issue) => ERROR_CATALOG.budget_limit_exceeded.format(locale, issue),
  },

  session_quota_exhausted: {
    code: 'session_quota_exhausted',
    owningSystem: 'ai.quota',
    actualCause: 'Five-hour rolling token quota pool is exhausted.',
    resourceCategory: 'model_token_quota',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'wait_quota_reset',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.session_quota_exhausted',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      if (typeof req === 'number' && typeof avail === 'number') {
        return {
          title: isVi ? 'Hạn mức Token 5 giờ không đủ' : 'Model Usage Quota Is Insufficient',
          reason: isVi
            ? `Cửa sổ 5 giờ của tài khoản chỉ còn ${fmtTokens(avail, locale)} token, nhưng tác vụ này cần khoảng ${fmtTokens(req, locale)} token.`
            : `The selected account has ${fmtTokens(avail, locale)} tokens available in its 5-hour window, but this task requires an estimated ${fmtTokens(req, locale)} tokens.`,
          resolution: isVi
            ? 'Chờ cửa sổ 5 giờ tự động reset, chọn một tài khoản AI khác còn hạn mức hoặc thu nhỏ phạm vi tác vụ.'
            : 'Wait for the 5-hour quota reset, select another eligible AI account, or reduce the task scope.',
        };
      }
      return {
        title: isVi ? 'Đã hết Hạn mức Token 5 giờ' : '5-Hour Model Token Quota Exhausted',
        reason: isVi
          ? 'Hạn mức token cửa sổ 5 giờ của tài khoản AI đang chọn đã dùng hết (không liên quan đến tiền mặt).'
          : 'The selected account’s 5-hour rolling token quota is exhausted (separate from monetary balance).',
        resolution: isVi
          ? 'Chờ hạn mức 5 giờ làm mới hoặc chuyển sang tài khoản AI khác.'
          : 'Wait for the 5-hour quota reset or select another eligible AI account.',
      };
    },
  },

  session_quota_insufficient: {
    code: 'session_quota_insufficient',
    owningSystem: 'ai.quota',
    actualCause: 'Remaining 5-hour session token quota is below the tokens needed for the next request.',
    resourceCategory: 'model_token_quota',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'wait_quota_reset',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.session_quota_insufficient',
    format: (locale, issue) => ERROR_CATALOG.session_quota_exhausted.format(locale, issue),
  },

  weekly_quota_exhausted: {
    code: 'weekly_quota_exhausted',
    owningSystem: 'ai.quota',
    actualCause: 'Weekly token quota pool on this Provider plan is exhausted.',
    resourceCategory: 'model_token_quota',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    secondaryAction: 'wait_quota_reset',
    localizationKey: 'errors.ai.weekly_quota_exhausted',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      if (typeof req === 'number' && typeof avail === 'number') {
        return {
          title: isVi ? 'Hạn mức Token tuần không đủ' : 'Model Usage Quota Is Insufficient',
          reason: isVi
            ? `Hạn mức tuần của tài khoản chỉ còn ${fmtTokens(avail, locale)} token, nhưng tác vụ cần ước tính ${fmtTokens(req, locale)} token.`
            : `The selected account has ${fmtTokens(avail, locale)} weekly tokens available, but this task requires an estimated ${fmtTokens(req, locale)} tokens.`,
          resolution: isVi
            ? 'Chờ reset hạn mức tuần (00:00 Thứ Hai), nâng cấp gói hoặc chọn tài khoản AI khác.'
            : 'Wait for the weekly quota reset, upgrade your plan, or select another eligible AI account.',
        };
      }
      return {
        title: isVi ? 'Đã hết Hạn mức Token tuần' : 'Weekly Model Token Quota Exhausted',
        reason: isVi
          ? 'Tài khoản AI đang chọn đã dùng hết hạn mức token trong tuần.'
          : 'The selected AI account has exhausted its weekly token usage quota.',
        resolution: isVi
          ? 'Chọn một tài khoản AI khác còn hạn mức, nâng cấp gói hoặc chờ reset đầu tuần.'
          : 'Select another eligible AI account, upgrade your plan, or wait for the weekly reset.',
      };
    },
  },

  weekly_quota_insufficient: {
    code: 'weekly_quota_insufficient',
    owningSystem: 'ai.quota',
    actualCause: 'Remaining weekly token quota is below what this task requires.',
    resourceCategory: 'model_token_quota',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    secondaryAction: 'wait_quota_reset',
    localizationKey: 'errors.ai.weekly_quota_insufficient',
    format: (locale, issue) => ERROR_CATALOG.weekly_quota_exhausted.format(locale, issue),
  },

  monthly_quota_exhausted: {
    code: 'monthly_quota_exhausted',
    owningSystem: 'ai.quota',
    actualCause: 'Plan period token quota pool is exhausted.',
    resourceCategory: 'model_token_quota',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    secondaryAction: 'wait_quota_reset',
    localizationKey: 'errors.ai.weekly_quota_exhausted',
    format: (locale, issue) => ERROR_CATALOG.weekly_quota_exhausted.format(locale, issue),
  },

  insufficient_remaining_quota: {
    code: 'insufficient_remaining_quota',
    owningSystem: 'ai.quota',
    actualCause: 'Remaining token quota is lower than the next AI request requirement.',
    resourceCategory: 'model_token_quota',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'wait_quota_reset',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.session_quota_insufficient',
    format: (locale, issue) => ERROR_CATALOG.session_quota_exhausted.format(locale, issue),
  },

  quota_exhausted: {
    code: 'quota_exhausted',
    owningSystem: 'ai.quota',
    actualCause: 'Available AI model token quota has been exhausted.',
    resourceCategory: 'model_token_quota',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'wait_quota_reset',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.quota_exhausted',
    format: (locale, issue) => ERROR_CATALOG.session_quota_exhausted.format(locale, issue),
  },

  context_window_exceeded: {
    code: 'context_window_exceeded',
    owningSystem: 'ai.pipeline',
    actualCause: 'Prompt payload exceeds the selected model context window.',
    resourceCategory: 'model_capability',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.context_window_exceeded',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Vượt Cửa sổ Ngữ cảnh Model' : 'Model Context Window Exceeded',
        reason: isVi
          ? 'Yêu cầu hiện tại lớn hơn giới hạn cửa sổ ngữ cảnh (context window) của model đang chọn.'
          : 'This request exceeds the selected model’s maximum context window.',
        resolution: isVi
          ? 'Chọn một model có cửa sổ ngữ cảnh lớn hơn hoặc thu gọn phạm vi ngữ cảnh.'
          : 'Switch to a model with a larger context window or enable focused context mode.',
      };
    },
  },

  max_output_exceeded: {
    code: 'max_output_exceeded',
    owningSystem: 'ai.pipeline',
    actualCause: 'Requested output tokens exceed the model maximum output limit.',
    resourceCategory: 'model_capability',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.max_output_exceeded',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Vượt Giới hạn Đầu ra Model' : 'Model Output Limit Exceeded',
        reason: isVi
          ? 'Độ dài kết quả yêu cầu vượt quá giới hạn token đầu ra tối đa của model.'
          : 'The requested response exceeds the model’s maximum output token limit.',
        resolution: isVi
          ? 'Chọn model hỗ trợ đầu ra lớn hơn hoặc chia nhỏ bước thực thi.'
          : 'Select a model with a higher output limit or reduce task scope.',
      };
    },
  },

  rpm_limit_exceeded: {
    code: 'rpm_limit_exceeded',
    owningSystem: 'ai.rate_limit',
    actualCause: 'Requests-per-minute (RPM) rate limit reached on this account.',
    resourceCategory: 'model_token_quota',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'wait_quota_reset',
    localizationKey: 'errors.ai.rpm_limit_exceeded',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Chạm Giới hạn Tốc độ Yêu cầu (RPM)' : 'Request Rate Limit Reached',
        reason: isVi
          ? 'Tài khoản AI đang đạt giới hạn số yêu cầu mỗi phút (RPM).'
          : 'This AI account has temporarily reached its requests-per-minute limit.',
        resolution: isVi
          ? 'Chờ trong giây lát để tốc độ tự động mở lại hoặc phân tải sang tài khoản khác.'
          : 'Wait briefly for the rate limit window to clear or use another AI account.',
      };
    },
  },

  tpm_limit_exceeded: {
    code: 'tpm_limit_exceeded',
    owningSystem: 'ai.rate_limit',
    actualCause: 'Tokens-per-minute (TPM) throughput limit reached on this account.',
    resourceCategory: 'model_token_quota',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'wait_quota_reset',
    localizationKey: 'errors.ai.tpm_limit_exceeded',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Chạm Giới hạn Thông lượng Token (TPM)' : 'Token Throughput Limit Reached',
        reason: isVi
          ? 'Tài khoản AI đang tạm đạt giới hạn số token xử lý mỗi phút (TPM).'
          : 'This AI account has temporarily reached its tokens-per-minute throughput limit.',
        resolution: isVi
          ? 'Chờ giây lát để thông lượng mở lại hoặc chuyển sang tài khoản khác.'
          : 'Wait briefly for throughput to free up or select another AI account.',
      };
    },
  },

  concurrency_limit_reached: {
    code: 'concurrency_limit_reached',
    owningSystem: 'ai.concurrency',
    actualCause: 'Account maximum concurrent AI requests limit is full.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'wait_quota_reset',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.concurrency_limit_reached',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Tài khoản đang chạy tối đa luồng' : 'Concurrent Request Limit Reached',
        reason: isVi
          ? 'Tài khoản AI này đang xử lý tối đa số tác vụ đồng thời cho phép.'
          : 'This AI account is already handling its maximum number of simultaneous requests.',
        resolution: isVi
          ? 'Tác vụ sẽ tự chạy tiếp khi có luồng trống, hoặc bạn có thể chuyển sang tài khoản khác.'
          : 'Wait for an active request to complete or switch to another AI account.',
      };
    },
  },

  cooldown_active: {
    code: 'cooldown_active',
    owningSystem: 'ai.account',
    actualCause: 'Provider account is in temporary rate-limit cooldown.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'wait_quota_reset',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.cooldown_active',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Tài khoản AI đang hồi tốc độ' : 'AI Account Cooling Down',
        reason: isVi
          ? 'Tài khoản AI đang trong thời gian chờ ngắn sau đợt giới hạn tốc độ.'
          : 'This AI account is in a brief rate-limit cooldown period.',
        resolution: isVi
          ? 'Chờ hết thời gian hồi hoặc chuyển sang tài khoản AI khác.'
          : 'Wait for the cooldown to end or select another AI account.',
      };
    },
  },

  account_not_found: {
    code: 'account_not_found',
    owningSystem: 'ai.account',
    actualCause: 'Referenced AI Provider account does not exist.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.account_not_found',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Không tìm thấy Tài khoản AI' : 'AI Account Not Found',
        reason: isVi
          ? 'Tài khoản Provider được chọn không còn tồn tại.'
          : 'The selected Provider account could not be found.',
        resolution: isVi
          ? 'Mở quản lý AI Providers để chọn hoặc đăng ký một tài khoản hoạt động.'
          : 'Open AI Providers to select or subscribe to an active account.',
      };
    },
  },

  missing_account_record: {
    code: 'missing_account_record',
    owningSystem: 'ai.account',
    actualCause: 'Subscription references a missing account record.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.account_not_found',
    format: (locale, issue) => ERROR_CATALOG.account_not_found.format(locale, issue),
  },

  account_inactive: {
    code: 'account_inactive',
    owningSystem: 'ai.account',
    actualCause: 'Provider account is disabled or paused.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.account_inactive',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Tài khoản AI đang tạm tắt' : 'AI Account Inactive',
        reason: isVi
          ? 'Tài khoản Provider được chọn hiện đang tạm dừng hoặc tắt.'
          : 'The selected Provider account is currently disabled or paused.',
        resolution: isVi
          ? 'Kích hoạt lại tài khoản trong AI Providers hoặc chọn một tài khoản khác đang hoạt động.'
          : 'Re-enable this account in AI Providers or switch to another active account.',
      };
    },
  },

  account_disabled: {
    code: 'account_disabled',
    owningSystem: 'ai.account',
    actualCause: 'Provider account has been disabled.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    secondaryAction: 'switch_ai_account',
    localizationKey: 'errors.ai.account_inactive',
    format: (locale, issue) => ERROR_CATALOG.account_inactive.format(locale, issue),
  },

  account_removed: {
    code: 'account_removed',
    owningSystem: 'ai.account',
    actualCause: 'Provider account was removed.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.account_removed',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Tài khoản AI đã bị gỡ' : 'AI Account Removed',
        reason: isVi
          ? 'Tài khoản Provider này đã được gỡ khỏi danh sách hoạt động.'
          : 'This Provider account has been removed from your active accounts.',
        resolution: isVi
          ? 'Chọn một tài khoản AI khác đang hoạt động.'
          : 'Select another active AI Provider account.',
      };
    },
  },

  account_unavailable: {
    code: 'account_unavailable',
    owningSystem: 'ai.account',
    actualCause: 'Provider account is currently unavailable for execution.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    secondaryAction: 'open_ai_billing',
    localizationKey: 'errors.ai.account_unavailable',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Tài khoản AI không khả dụng' : 'AI Account Unavailable',
        reason: isVi
          ? 'Tài khoản Provider đang chọn hiện không sẵn sàng xử lý yêu cầu.'
          : 'The selected Provider account is currently unavailable to run tasks.',
        resolution: isVi
          ? 'Kiểm tra trạng thái gói trong AI Providers hoặc chuyển sang tài khoản khác.'
          : 'Check the account status in AI Providers or switch to another active account.',
      };
    },
  },

  subscription_inactive: {
    code: 'subscription_inactive',
    owningSystem: 'ai.subscription',
    actualCause: 'No active AI Provider subscription is selected or the subscription has expired.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.subscription_inactive',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Gói AI chưa kích hoạt hoặc đã hết hạn' : 'AI Subscription Inactive',
        reason: isVi
          ? 'Gói đăng ký AI được chọn hiện không hoạt động hoặc đã hết hạn.'
          : 'The selected AI subscription is inactive or expired.',
        resolution: isVi
          ? 'Gia hạn gói hiện tại hoặc đăng ký một gói AI Provider mới trong mục AI Agents.'
          : 'Renew your subscription or activate an AI Provider plan in AI Agents.',
      };
    },
  },

  account_subscription_inactive: {
    code: 'account_subscription_inactive',
    owningSystem: 'ai.subscription',
    actualCause: 'Account subscription is inactive.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.subscription_inactive',
    format: (locale, issue) => ERROR_CATALOG.subscription_inactive.format(locale, issue),
  },

  subscription_not_found: {
    code: 'subscription_not_found',
    owningSystem: 'ai.subscription',
    actualCause: 'Referenced subscription ID does not exist.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.subscription_inactive',
    format: (locale, issue) => ERROR_CATALOG.subscription_inactive.format(locale, issue),
  },

  subscription_cancelled: {
    code: 'subscription_cancelled',
    owningSystem: 'ai.subscription',
    actualCause: 'Subscription has been cancelled.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.subscription_cancelled',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Gói AI đã bị hủy' : 'AI Subscription Cancelled',
        reason: isVi
          ? 'Gói thuê bao AI này đã bị hủy và không thể tiếp tục gia hạn trực tiếp.'
          : 'This AI subscription has been cancelled and cannot be renewed directly.',
        resolution: isVi
          ? 'Đăng ký một gói AI mới trong mục AI Providers.'
          : 'Activate a new subscription in AI Providers.',
      };
    },
  },

  subscription_or_plan_not_found: {
    code: 'subscription_or_plan_not_found',
    owningSystem: 'ai.subscription',
    actualCause: 'Target subscription or plan ID could not be resolved.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.plan_not_found',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Không tìm thấy Gói dịch vụ AI' : 'AI Plan Not Found',
        reason: isVi
          ? 'Không tìm thấy gói đăng ký hoặc hạng mức AI tương ứng.'
          : 'The selected AI subscription or plan tier could not be found.',
        resolution: isVi
          ? 'Mở cửa hàng AI Providers để chọn một gói hợp lệ.'
          : 'Open the AI Provider Store to choose a valid plan.',
      };
    },
  },

  account_subscription_mismatch: {
    code: 'account_subscription_mismatch',
    owningSystem: 'ai.subscription',
    actualCause: 'Selected account does not match the selected subscription.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.account_subscription_mismatch',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Tài khoản và Gói AI không khớp' : 'Account and Subscription Mismatch',
        reason: isVi
          ? 'Tài khoản AI được chọn không khớp với gói đăng ký đang liên kết.'
          : 'The selected AI account does not match the chosen subscription.',
        resolution: isVi
          ? 'Chọn lại tài khoản AI hợp lệ từ danh sách thả xuống.'
          : 'Re-select an active AI account from the dropdown.',
      };
    },
  },

  provider_mismatch: {
    code: 'provider_mismatch',
    owningSystem: 'ai.subscription',
    actualCause: 'Selected provider does not match the subscription provider.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.provider_mismatch',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Nhà cung cấp AI không khớp' : 'Provider Mismatch',
        reason: isVi
          ? 'Gói AI đang chọn thuộc một nhà cung cấp khác với cấu hình hiện tại.'
          : 'The selected plan belongs to a different AI Provider.',
        resolution: isVi
          ? 'Chọn lại nhà cung cấp và tài khoản tương ứng.'
          : 'Select a matching Provider and account.',
      };
    },
  },

  routing_disabled: {
    code: 'routing_disabled',
    owningSystem: 'ai.router',
    actualCause: 'Account is excluded from automatic AI routing.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.routing_disabled',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Tài khoản đang tắt định tuyến tự động' : 'Automatic Routing Disabled',
        reason: isVi
          ? 'Tài khoản AI này đang tắt chế độ AI Router tự động.'
          : 'This account is currently excluded from automatic AI Router selection.',
        resolution: isVi
          ? 'Bật định tuyến cho tài khoản này hoặc chuyển sang chọn tài khoản thủ công.'
          : 'Enable routing for this account or use manual account selection.',
      };
    },
  },

  model_not_found: {
    code: 'model_not_found',
    owningSystem: 'ai.models',
    actualCause: 'Requested AI model ID does not exist in the catalog.',
    resourceCategory: 'model_capability',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.model_not_found',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Không tìm thấy Mô hình AI' : 'AI Model Not Found',
        reason: isVi
          ? 'Mô hình AI được chọn không tồn tại trong danh mục hỗ trợ.'
          : 'The selected AI model does not exist in the model catalog.',
        resolution: isVi
          ? 'Chọn một mô hình hợp lệ khác được hỗ trợ bởi gói của bạn.'
          : 'Choose another supported model included in your plan.',
      };
    },
  },

  model_unavailable: {
    code: 'model_unavailable',
    owningSystem: 'ai.models',
    actualCause: 'Selected AI model is temporarily unavailable.',
    resourceCategory: 'model_capability',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.model_unavailable',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Mô hình AI tạm thời không khả dụng' : 'AI Model Unavailable',
        reason: isVi
          ? 'Mô hình AI bạn chọn hiện đang tạm ngưng phục vụ.'
          : 'The selected AI model is currently unavailable.',
        resolution: isVi
          ? 'Chọn một mô hình khác đang sẵn sàng.'
          : 'Select another available model.',
      };
    },
  },

  model_not_permitted_for_account: {
    code: 'model_not_permitted_for_account',
    owningSystem: 'ai.models',
    actualCause: 'Current Provider account tier does not grant access to the selected model.',
    resourceCategory: 'model_capability',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    secondaryAction: 'open_ai_billing',
    localizationKey: 'errors.ai.model_not_permitted',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Gói AI không hỗ trợ Mô hình này' : 'Model Not Included in Plan',
        reason: isVi
          ? 'Tài khoản hoặc gói AI đang chọn không bao gồm quyền sử dụng mô hình này.'
          : 'Your selected AI account or subscription plan does not permit this model.',
        resolution: isVi
          ? 'Chọn một mô hình nằm trong gói hiện tại hoặc nâng cấp gói AI.'
          : 'Choose a model included in your current plan or upgrade your subscription.',
      };
    },
  },

  model_not_permitted_for_subscription: {
    code: 'model_not_permitted_for_subscription',
    owningSystem: 'ai.models',
    actualCause: 'Subscription entitlements do not include the requested model.',
    resourceCategory: 'model_capability',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    secondaryAction: 'open_ai_billing',
    localizationKey: 'errors.ai.model_not_permitted',
    format: (locale, issue) => ERROR_CATALOG.model_not_permitted_for_account.format(locale, issue),
  },

  model_incompatible_select_model: {
    code: 'model_incompatible_select_model',
    owningSystem: 'ai.models',
    actualCause: 'Target account during manual switch does not support the project’s current model.',
    resourceCategory: 'model_capability',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.model_incompatible_select_model',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Cần chọn Mô hình tương thích' : 'Select a Compatible Model',
        reason: isVi
          ? 'Tài khoản đích không hỗ trợ mô hình hiện tại của dự án.'
          : 'The target account does not support this project’s current model.',
        resolution: isVi
          ? 'Chọn một mô hình tương thích được tài khoản đích hỗ trợ để tiếp tục.'
          : 'Pick a compatible model supported by the target account to resume.',
      };
    },
  },

  retired_model_not_allowed: {
    code: 'retired_model_not_allowed',
    owningSystem: 'ai.models',
    actualCause: 'Selected model has been retired and cannot start new workloads.',
    resourceCategory: 'model_capability',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.retired_model',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Mô hình đã ngừng hỗ trợ' : 'Retired Model Selected',
        reason: isVi
          ? 'Mô hình cũ này đã ngừng hoạt động và không thể khởi chạy dự án mới.'
          : 'This legacy model has been retired and cannot run new tasks.',
        resolution: isVi
          ? 'Chọn một mô hình thế hệ mới hơn trong danh sách.'
          : 'Select a current-generation model from the model dropdown.',
      };
    },
  },

  pricing_unverified: {
    code: 'pricing_unverified',
    owningSystem: 'ai.billing',
    actualCause: 'Model billing rates are not verified.',
    resourceCategory: 'api_prepaid_credit',
    budgetCategory: 'api_prepaid_credit',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.pricing_unverified',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Chưa xác minh Biểu phí Model' : 'Model Pricing Unverified',
        reason: isVi
          ? 'Biểu phí API của mô hình này hiện chưa được xác minh để tính cước tự động.'
          : 'Pricing metadata for this model is currently unverified.',
        resolution: isVi
          ? 'Chọn một mô hình khác đã xác minh biểu phí.'
          : 'Select another model with verified pricing.',
      };
    },
  },

  duplicate_request_id: {
    code: 'duplicate_request_id',
    owningSystem: 'ai.pipeline',
    actualCause: 'Duplicate AI request ID blocked to prevent double billing.',
    resourceCategory: 'system',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'retry',
    localizationKey: 'errors.ai.duplicate_request',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Đã chặn Yêu cầu Trùng lặp' : 'Duplicate Request Prevented',
        reason: isVi
          ? 'Yêu cầu AI này đã được ghi nhận trước đó để tránh trừ phí hai lần.'
          : 'This request was already processed, so the duplicate was safely ignored.',
        resolution: isVi
          ? 'Tiếp tục thao tác bình thường; không có khoản phí nào bị trừ thêm.'
          : 'Continue normally; no extra credits or tokens were charged.',
      };
    },
  },

  max_slots_reached: {
    code: 'max_slots_reached',
    owningSystem: 'ai.account',
    actualCause: 'Maximum AI account slots reached.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.ai.max_slots_reached',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Đã đạt Số khe Tài khoản Tối đa' : 'Maximum Account Slots Reached',
        reason: isVi
          ? 'Bạn đã mở khóa tối đa số khe tài khoản AI hỗ trợ.'
          : 'You have already unlocked the maximum number of AI account slots.',
        resolution: isVi
          ? 'Quản lý hoặc nâng cấp các tài khoản AI hiện có.'
          : 'Manage or upgrade your existing AI accounts instead.',
      };
    },
  },

  plan_not_found: {
    code: 'plan_not_found',
    owningSystem: 'ai.subscription',
    actualCause: 'Requested AI plan does not exist.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.plan_not_found',
    format: (locale, issue) => ERROR_CATALOG.subscription_or_plan_not_found.format(locale, issue),
  },

  account_capacity_full: {
    code: 'account_capacity_full',
    owningSystem: 'ai.account',
    actualCause: 'All unlocked AI account slots are occupied.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.account_capacity_full',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Hết khe Tài khoản AI' : 'AI Account Slots Full',
        reason: isVi
          ? 'Tất cả khe tài khoản AI hiện có đều đã được sử dụng.'
          : 'All unlocked AI account slots are currently occupied.',
        resolution: isVi
          ? 'Mở thêm khe tài khoản mới hoặc gỡ một tài khoản không còn dùng.'
          : 'Upgrade your account slot capacity or remove an unused account.',
      };
    },
  },

  duplicate_account_id: {
    code: 'duplicate_account_id',
    owningSystem: 'ai.account',
    actualCause: 'Account ID already exists.',
    resourceCategory: 'provider_account',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'retry',
    localizationKey: 'errors.ai.duplicate_account_id',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Trùng Mã Tài khoản' : 'Duplicate Account',
        reason: isVi
          ? 'Tài khoản này đã tồn tại trong hệ thống.'
          : 'An account with this identifier already exists.',
        resolution: isVi
          ? 'Vui lòng thử tạo lại tài khoản.'
          : 'Please try creating the account again.',
      };
    },
  },

  invalid_amount: {
    code: 'invalid_amount',
    owningSystem: 'finance.billing',
    actualCause: 'Entered monetary amount is zero, negative, or invalid.',
    resourceCategory: 'company_cash',
    budgetCategory: 'company_cash',
    severity: 'warning',
    suggestedAction: 'retry',
    localizationKey: 'errors.finance.invalid_amount',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Số tiền không hợp lệ' : 'Invalid Amount',
        reason: isVi
          ? 'Số tiền nhập vào phải lớn hơn 0.'
          : 'The entered amount must be greater than zero.',
        resolution: isVi
          ? 'Nhập một số tiền hợp lệ lớn hơn 0 rồi thử lại.'
          : 'Enter a positive amount and try again.',
      };
    },
  },

  topup_failed: {
    code: 'topup_failed',
    owningSystem: 'ai.billing',
    actualCause: 'API prepaid credit top-up could not be completed.',
    resourceCategory: 'api_prepaid_credit',
    budgetCategory: 'api_prepaid_credit',
    severity: 'warning',
    suggestedAction: 'open_ai_billing',
    localizationKey: 'errors.ai.topup_failed',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Không thể nạp Tín dụng API' : 'API Credit Top-Up Failed',
        reason: isVi
          ? 'Không thể hoàn tất giao dịch nạp tín dụng cho tài khoản API này.'
          : 'Could not complete the prepaid credit top-up for this account.',
        resolution: isVi
          ? 'Kiểm tra lại tài khoản API và số dư Tiền mặt Công ty rồi thử lại.'
          : 'Verify the API account and Company Cash balance, then try again.',
      };
    },
  },

  // =========================================================================
  // 4. GAME CLOCK & SCHEDULE
  // =========================================================================
  player_activity_in_progress: {
    code: 'player_activity_in_progress',
    owningSystem: 'clock.scheduler',
    actualCause: 'Founder is currently occupied with another timed player activity.',
    resourceCategory: 'schedule',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.clock.player_activity_in_progress',
    format: (locale) => {
      const isVi = isVietnameseLocale(locale);
      return {
        title: isVi ? 'Founder đang bận việc khác' : 'Founder Already Busy',
        reason: isVi
          ? 'Bạn hiện đang thực hiện một hoạt động khác trên dòng thời gian.'
          : 'Your Founder is currently busy with another scheduled activity.',
        resolution: isVi
          ? 'Chờ hoạt động hiện tại hoàn tất rồi bắt đầu công việc tiếp theo.'
          : 'Wait for the current activity to finish before starting a new one.',
      };
    },
  },

  // =========================================================================
  // 5. VIRTUAL OFFICE & CONSTRUCTION
  // =========================================================================
  insufficient_money: {
    code: 'insufficient_money',
    owningSystem: 'office.builder',
    actualCause: 'Company Cash balance is insufficient for this construction or furniture purchase.',
    resourceCategory: 'company_cash',
    budgetCategory: 'company_cash',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.insufficient_money',
    format: (locale, issue) => {
      const isVi = isVietnameseLocale(locale);
      const req = issue?.requiredAmount;
      const avail = issue?.availableAmount;
      if (typeof req === 'number' && typeof avail === 'number') {
        const reqStr = fmtUsd(req, locale);
        const availStr = fmtUsd(avail, locale);
        const diffStr = fmtUsd(Math.max(0, req - avail), locale);
        return {
          title: isVi ? 'Không đủ Tiền mặt Xây dựng' : 'Insufficient Company Cash for Construction',
          reason: isVi
            ? `Hạng mục xây dựng cần ${reqStr}, nhưng Tiền mặt Công ty hiện chỉ có ${availStr} (thiếu ${diffStr}).`
            : `This construction item costs ${reqStr}, but Company Cash is ${availStr} (shortfall: ${diffStr}).`,
          resolution: isVi
            ? `Kiếm thêm ${diffStr} Tiền mặt Công ty rồi thử lại.`
            : `Earn at least ${diffStr} more in Company Cash and try again.`,
        };
      }
      return {
        title: isVi ? 'Không đủ Tiền mặt Xây dựng' : 'Insufficient Funds for Construction',
        reason: isVi
          ? 'Số dư Tiền mặt Công ty hiện không đủ để thanh toán hạng mục xây dựng này.'
          : 'Your Company Cash balance is not enough for this construction action.',
        resolution: isVi
          ? 'Kiếm thêm tiền mặt từ dự án hoặc sản phẩm trước khi xây dựng.'
          : 'Earn additional Company Cash before purchasing this build item.',
      };
    },
  },

  min_room_size_3x3: {
    code: 'min_room_size_3x3',
    owningSystem: 'office.builder',
    actualCause: 'Room dimensions are smaller than 3x3 tiles.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.min_room_size_3x3',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Phòng quá nhỏ' : 'Room Too Small',
      reason:
        isVietnameseLocale(locale)
          ? 'Phòng tối thiểu phải rộng từ 3×3 ô.'
          : 'Every office room must be at least 3×3 tiles.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Kéo vùng rộng tối thiểu 3×3 ô để tạo phòng.'
          : 'Drag an area of at least 3×3 tiles.',
    }),
  },

  outside_unlocked_plot: {
    code: 'outside_unlocked_plot',
    owningSystem: 'office.builder',
    actualCause: 'Placement or room extends outside unlocked buildable area.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.outside_unlocked_plot',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Ngoài khu vực đã mở khóa' : 'Outside Unlocked Plot',
      reason:
        isVietnameseLocale(locale)
          ? 'Vị trí chọn vượt ra ngoài phạm vi mặt bằng đã mở khóa.'
          : 'The target area extends outside your unlocked floor space.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Đặt bên trong vùng sáng hoặc mở rộng mặt bằng trước.'
          : 'Place inside the unlocked boundary or expand your plot first.',
    }),
  },

  room_collision: {
    code: 'room_collision',
    owningSystem: 'office.builder',
    actualCause: 'New room overlaps an existing room.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.room_collision',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Trùng vị trí phòng' : 'Room Overlap',
      reason:
        isVietnameseLocale(locale)
          ? 'Khu vực chọn bị chồng lấn lên một phòng hiện có.'
          : 'The target area overlaps an existing room.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chọn một khu vực trống không giao cắt phòng khác.'
          : 'Choose an empty space that does not overlap another room.',
    }),
  },

  room_not_found: {
    code: 'room_not_found',
    owningSystem: 'office.builder',
    actualCause: 'Referenced room ID does not exist.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.room_not_found',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không tìm thấy Phòng' : 'Room Not Found',
      reason:
        isVietnameseLocale(locale)
          ? 'Phòng bạn chọn không còn tồn tại trong sơ đồ văn phòng.'
          : 'The selected room could not be found in the floor plan.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chọn một phòng khác trên bản đồ.'
          : 'Select an existing room on the map.',
    }),
  },

  shrink_would_invalidate_furniture: {
    code: 'shrink_would_invalidate_furniture',
    owningSystem: 'office.builder',
    actualCause: 'Shrinking room would leave existing furniture outside the walls.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.shrink_would_invalidate_furniture',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Nội thất bị vướng khi thu hẹp' : 'Furniture Blocks Room Resize',
      reason:
        isVietnameseLocale(locale)
          ? 'Thu hẹp phòng sẽ khiến một số đồ đạc nằm ngoài ranh giới phòng.'
          : 'Shrinking this room would leave existing furniture outside its walls.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Di chuyển hoặc gỡ bớt đồ ở mép phòng trước khi thu hẹp.'
          : 'Move or remove furniture near the edge before resizing.',
    }),
  },

  furniture_blocks_doorway: {
    code: 'furniture_blocks_doorway',
    owningSystem: 'office.builder',
    actualCause: 'Existing furniture blocks the doorway location.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.furniture_blocks_doorway',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Nội thất chắn cửa ra vào' : 'Furniture Blocks Doorway',
      reason:
        isVietnameseLocale(locale)
          ? 'Không thể đặt cửa tại vị trí đang có đồ đạc chắn ngang.'
          : 'Existing furniture blocks that doorway tile.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Di chuyển nội thất ra chỗ khác trước khi mở cửa.'
          : 'Move the furniture out of the way before placing the doorway.',
    }),
  },

  split_leaves_room_too_small: {
    code: 'split_leaves_room_too_small',
    owningSystem: 'office.builder',
    actualCause: 'Splitting room creates a half smaller than 3x3.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.split_leaves_room_too_small',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không thể chia phòng' : 'Cannot Split Room',
      reason:
        isVietnameseLocale(locale)
          ? 'Chia phòng ở vị trí này sẽ làm một nửa nhỏ hơn mức tối thiểu 3×3 ô.'
          : 'Splitting here would make one of the rooms smaller than 3×3 tiles.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Mở rộng phòng trước hoặc chọn vị trí chia ở giữa hơn.'
          : 'Expand the room first or split closer to the center.',
    }),
  },

  rooms_must_share_full_aligned_edge: {
    code: 'rooms_must_share_full_aligned_edge',
    owningSystem: 'office.builder',
    actualCause: 'Selected rooms do not share a complete aligned wall edge for merging.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.rooms_must_share_full_aligned_edge',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không thể gộp hai phòng' : 'Rooms Cannot Be Merged',
      reason:
        isVietnameseLocale(locale)
          ? 'Hai phòng phải tiếp giáp thẳng hàng trọn vẹn một cạnh mới có thể gộp.'
          : 'Both rooms must share a full aligned edge to merge cleanly.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Điều chỉnh kích thước để hai phòng khớp cạnh trước khi gộp.'
          : 'Align the edges of both rooms before merging.',
    }),
  },

  cannot_demolish_last_room: {
    code: 'cannot_demolish_last_room',
    owningSystem: 'office.builder',
    actualCause: 'Studio must always retain at least one room.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.cannot_demolish_last_room',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không thể phá phòng cuối cùng' : 'Cannot Demolish Final Room',
      reason:
        isVietnameseLocale(locale)
          ? 'Trụ sở bắt buộc phải giữ lại ít nhất một phòng hoạt động.'
          : 'Your studio must keep at least one remaining room.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Xây thêm phòng mới trước nếu bạn muốn thay thế phòng này.'
          : 'Build another room first if you want to remove this one.',
    }),
  },

  unknown_item: {
    code: 'unknown_item',
    owningSystem: 'office.builder',
    actualCause: 'Furniture item ID not found in catalog.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.unknown_item',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Vật dụng không hợp lệ' : 'Unknown Build Item',
      reason:
        isVietnameseLocale(locale)
          ? 'Không tìm thấy vật dụng này trong danh mục xây dựng.'
          : 'This item could not be found in the office catalog.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chọn một vật dụng khác từ thanh công cụ xây dựng.'
          : 'Select another item from the build toolbar.',
    }),
  },

  invalid_rotation: {
    code: 'invalid_rotation',
    owningSystem: 'office.builder',
    actualCause: 'Rotation angle unsupported for item.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.office.invalid_rotation',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Góc xoay không hỗ trợ' : 'Unsupported Rotation',
      reason:
        isVietnameseLocale(locale)
          ? 'Góc xoay hiện tại không được hỗ trợ cho vật dụng này.'
          : 'This rotation angle is not supported for this object.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Xoay vật dụng sang góc khác rồi đặt lại.'
          : 'Rotate the item to another angle and place it again.',
    }),
  },

  must_place_inside_room: {
    code: 'must_place_inside_room',
    owningSystem: 'office.builder',
    actualCause: 'Object must be placed inside a built room.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.must_place_inside_room',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Cần đặt trong phòng' : 'Place Inside a Room',
      reason:
        isVietnameseLocale(locale)
          ? 'Vật dụng phải được đặt bên trong một phòng đã xây dựng.'
          : 'Objects must be placed inside a built room.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Di chuyển con trỏ vào bên trong phòng hoặc xây phòng trước.'
          : 'Move the cursor inside a room or build a room first.',
    }),
  },

  crosses_room_boundary: {
    code: 'crosses_room_boundary',
    owningSystem: 'office.builder',
    actualCause: 'Object footprint crosses a room wall boundary.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.crosses_room_boundary',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Vượt qua tường phòng' : 'Crosses Room Wall',
      reason:
        isVietnameseLocale(locale)
          ? 'Vật dụng không thể đặt đè xuyên qua tường ngăn giữa các phòng.'
          : 'This item cannot extend across a room wall boundary.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Đặt gọn toàn bộ vật dụng trong cùng một phòng.'
          : 'Position the entire item inside a single room.',
    }),
  },

  requires_desk_surface: {
    code: 'requires_desk_surface',
    owningSystem: 'office.builder',
    actualCause: 'Desktop accessory requires a desk or shelf support surface.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.requires_desk_surface',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Cần mặt bàn hỗ trợ' : 'Desk Surface Required',
      reason:
        isVietnameseLocale(locale)
          ? 'Thiết bị hoặc phụ kiện để bàn phải đặt lên mặt bàn hoặc kệ hợp lệ.'
          : 'Computers and desk accessories must sit on a desk or shelf surface.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Đặt một chiếc bàn trước rồi đặt thiết bị này lên trên.'
          : 'Place a desk first, then place this item on top of it.',
    }),
  },

  desktop_item_requires_desk: {
    code: 'desktop_item_requires_desk',
    owningSystem: 'office.builder',
    actualCause: 'Desktop item requires desk surface.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.requires_desk_surface',
    format: (locale, issue) => ERROR_CATALOG.requires_desk_surface.format(locale, issue),
  },

  desktop_slot_occupied: {
    code: 'desktop_slot_occupied',
    owningSystem: 'office.builder',
    actualCause: 'Desk surface tile already holds another device.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.desktop_slot_occupied',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Mặt bàn đã có thiết bị' : 'Desk Slot Occupied',
      reason:
        isVietnameseLocale(locale)
          ? 'Ô mặt bàn này đã có thiết bị khác đặt sẵn.'
          : 'That desk tile already holds another device.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chọn một ô mặt bàn trống khác.'
          : 'Pick an empty desk tile.',
    }),
  },

  rug_overlap: {
    code: 'rug_overlap',
    owningSystem: 'office.builder',
    actualCause: 'Rug overlaps another existing rug.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.rug_overlap',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Thảm bị chồng lên nhau' : 'Rug Overlap',
      reason:
        isVietnameseLocale(locale)
          ? 'Vị trí này đã có một tấm thảm khác.'
          : 'Another rug is already placed on these tiles.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chọn vị trí sàn trống hoặc gỡ tấm thảm cũ trước.'
          : 'Choose clear floor tiles or remove the existing rug first.',
    }),
  },

  wall_item_must_hug_wall: {
    code: 'wall_item_must_hug_wall',
    owningSystem: 'office.builder',
    actualCause: 'Wall-mounted item must be placed adjacent to a room wall.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.wall_item_must_hug_wall',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Cần đặt sát tường' : 'Must Sit Along a Wall',
      reason:
        isVietnameseLocale(locale)
          ? 'Đồ gắn tường phải được đặt sát vào tường phòng.'
          : 'Wall-mounted items must be positioned along a room wall.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Di chuyển vật dụng sát mép tường phòng.'
          : 'Move the item next to a room wall.',
    }),
  },

  wall_slot_occupied: {
    code: 'wall_slot_occupied',
    owningSystem: 'office.builder',
    actualCause: 'Wall tile already has an item mounted.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.wall_slot_occupied',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Vị trí tường đã có đồ' : 'Wall Slot Occupied',
      reason:
        isVietnameseLocale(locale)
          ? 'Ô tường này đã gắn vật dụng khác.'
          : 'Another wall item is already mounted here.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chọn một đoạn tường trống khác.'
          : 'Choose an empty wall tile.',
    }),
  },

  item_collision: {
    code: 'item_collision',
    owningSystem: 'office.builder',
    actualCause: 'Placement collides with another floor item.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.item_collision',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Vị trí bị vướng đồ' : 'Placement Blocked',
      reason:
        isVietnameseLocale(locale)
          ? 'Vị trí đặt bị trùng với đồ nội thất hiện có.'
          : 'This placement overlaps an existing object.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Di chuyển sang ô sàn trống khác.'
          : 'Place it on unobstructed floor tiles.',
    }),
  },

  cannot_block_doorway: {
    code: 'cannot_block_doorway',
    owningSystem: 'office.builder',
    actualCause: 'Item blocks a doorway access tile.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.cannot_block_doorway',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không thể chắn cửa ra vào' : 'Cannot Block Doorway',
      reason:
        isVietnameseLocale(locale)
          ? 'Không được đặt nội thất chắn ngay lối đi trước cửa.'
          : 'Items cannot block doorway entrance tiles.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chừa trống lối đi trước cửa để nhân sự di chuyển.'
          : 'Keep doorway tiles clear so agents can walk through.',
    }),
  },

  cannot_block_window: {
    code: 'cannot_block_window',
    owningSystem: 'office.builder',
    actualCause: 'Tall furniture cannot obstruct a window.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.cannot_block_window',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không thể chắn cửa sổ' : 'Cannot Block Window',
      reason:
        isVietnameseLocale(locale)
          ? 'Không đặt tủ kệ cao chắn ngang cửa sổ phòng.'
          : 'Tall racks and shelves cannot block room windows.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Đặt dọc theo bức tường kín không có cửa sổ.'
          : 'Place this item along a solid wall section.',
    }),
  },

  incompatible_room_function: {
    code: 'incompatible_room_function',
    owningSystem: 'office.builder',
    actualCause: 'Item does not match the room’s assigned department/function.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.incompatible_room_function',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không phù hợp chức năng phòng' : 'Incompatible Room Function',
      reason:
        isVietnameseLocale(locale)
          ? 'Vật dụng này không phù hợp với chức năng phòng ban hiện tại.'
          : 'This item does not fit the current room’s assigned function.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Đặt vào phòng có chức năng phù hợp hoặc đổi chức năng phòng trước.'
          : 'Place it in a matching room or change this room’s function first.',
    }),
  },

  missing_access_clearance: {
    code: 'missing_access_clearance',
    owningSystem: 'office.builder',
    actualCause: 'Workstation lacks an open floor tile for an agent to access it.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.missing_access_clearance',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Thiếu lối tiếp cận' : 'Missing Access Clearance',
      reason:
        isVietnameseLocale(locale)
          ? 'Cần ít nhất một ô sàn trống liền kề để Agent có thể tiếp cận và sử dụng thiết bị này.'
          : 'At least one open adjacent tile is required so agents can reach this workstation.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chừa lối đi trống cạnh bàn làm việc rồi đặt lại.'
          : 'Leave an open walkway tile beside the workstation.',
    }),
  },

  object_not_found: {
    code: 'object_not_found',
    owningSystem: 'office.builder',
    actualCause: 'Selected office furniture object no longer exists.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.office.object_not_found',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không tìm thấy Vật dụng' : 'Object Not Found',
      reason:
        isVietnameseLocale(locale)
          ? 'Vật dụng bạn chọn không còn nằm trong phòng.'
          : 'The selected object is no longer in this room.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chọn lại một vật dụng khác trên mặt bằng.'
          : 'Select another object on the floor plan.',
    }),
  },

  unknown_template: {
    code: 'unknown_template',
    owningSystem: 'office.builder',
    actualCause: 'Selected room template ID does not exist.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.unknown_template',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không tìm thấy Mẫu phòng' : 'Room Template Not Found',
      reason:
        isVietnameseLocale(locale)
          ? 'Mẫu thiết kế phòng này không tồn tại trong thư viện.'
          : 'This room template could not be found in the catalog.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chọn một mẫu phòng khác.'
          : 'Select a different room template.',
    }),
  },

  max_grid_reached: {
    code: 'max_grid_reached',
    owningSystem: 'office.builder',
    actualCause: 'Plot boundary has reached the maximum floor grid edge.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.office.max_grid_reached',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Đã mở rộng tối đa cạnh này' : 'Maximum Plot Edge Reached',
      reason:
        isVietnameseLocale(locale)
          ? 'Mặt bằng đã chạm giới hạn tối đa theo hướng này.'
          : 'This side of the floor plan has reached its maximum size.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Mở rộng sang hướng khác còn trống.'
          : 'Expand along another available side instead.',
    }),
  },

  nothing_to_undo: {
    code: 'nothing_to_undo',
    owningSystem: 'office.builder',
    actualCause: 'Undo stack is empty.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.office.nothing_to_undo',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không có gì để hoàn tác' : 'Nothing to Undo',
      reason:
        isVietnameseLocale(locale)
          ? 'Chưa có thao tác xây dựng nào gần đây để hoàn tác.'
          : 'There are no recent build changes to undo.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Tiếp tục chỉnh sửa mặt bằng của bạn.'
          : 'Continue editing your floor plan.',
    }),
  },

  insufficient_money_to_undo_refund: {
    code: 'insufficient_money_to_undo_refund',
    owningSystem: 'office.builder',
    actualCause: 'Not enough Company Cash to reverse a previous refund during undo.',
    resourceCategory: 'company_cash',
    budgetCategory: 'company_cash',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.insufficient_money_to_undo_refund',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không đủ Tiền mặt để hoàn tác' : 'Insufficient Cash to Undo',
      reason:
        isVietnameseLocale(locale)
          ? 'Hoàn tác thao tác gỡ đồ này cần trả lại khoản tiền đã hoàn trước đó, nhưng Tiền mặt Công ty chưa đủ.'
          : 'Undoing this removal reverses a prior refund, which requires more Company Cash than currently available.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Kiếm thêm Tiền mặt Công ty trước khi hoàn tác.'
          : 'Earn additional Company Cash before undoing.',
    }),
  },

  nothing_to_redo: {
    code: 'nothing_to_redo',
    owningSystem: 'office.builder',
    actualCause: 'Redo stack is empty.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.office.nothing_to_redo',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không có gì để làm lại' : 'Nothing to Redo',
      reason:
        isVietnameseLocale(locale)
          ? 'Không có thao tác nào đã hoàn tác để làm lại.'
          : 'There are no undone build changes to redo.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Tiếp tục thiết kế không gian của bạn.'
          : 'Continue designing your workspace.',
    }),
  },

  insufficient_money_to_redo: {
    code: 'insufficient_money_to_redo',
    owningSystem: 'office.builder',
    actualCause: 'Company Cash cannot cover the cost of redoing the build action.',
    resourceCategory: 'company_cash',
    budgetCategory: 'company_cash',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.office.insufficient_money_to_redo',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không đủ Tiền mặt để làm lại' : 'Insufficient Cash to Redo',
      reason:
        isVietnameseLocale(locale)
          ? 'Tiền mặt Công ty hiện không đủ để thanh toán lại thao tác xây dựng này.'
          : 'Company Cash is not enough to pay for redoing this build step.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Kiếm thêm Tiền mặt Công ty rồi thử lại.'
          : 'Earn additional Company Cash before redoing.',
    }),
  },

  industry_name_required: {
    code: 'industry_name_required',
    owningSystem: 'office.hierarchy',
    actualCause: 'Industry division name was empty.',
    resourceCategory: 'office_construction',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'retry',
    localizationKey: 'errors.office.industry_name_required',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Thiếu tên Phân khu Ngành' : 'Industry Division Name Required',
      reason:
        isVietnameseLocale(locale)
          ? 'Vui lòng nhập tên hợp lệ cho phân khu ngành trước khi tạo.'
          : 'Please enter a valid name for the industry division.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Nhập tên phân khu ngành rồi nhấn xác nhận lại.'
          : 'Type a division name and submit again.',
    }),
  },

  // =========================================================================
  // 6. AGENTS, SUBAGENTS & TOOLS
  // =========================================================================
  tool_unavailable: {
    code: 'tool_unavailable',
    owningSystem: 'agents.tools',
    actualCause: 'Requested agent tool is not enabled or available.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'review_team_assignments',
    localizationKey: 'errors.agents.tool_unavailable',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Công cụ Agent chưa sẵn sàng' : 'Agent Tool Unavailable',
      reason:
        isVietnameseLocale(locale)
          ? 'Công cụ mà Agent yêu cầu hiện chưa được kích hoạt.'
          : 'The tool requested by this agent is currently unavailable.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Kiểm tra cấu hình công cụ và vai trò Agent.'
          : 'Review agent role and tool assignments.',
    }),
  },

  permission_denied: {
    code: 'permission_denied',
    owningSystem: 'agents.tools',
    actualCause: 'Agent lacks permission to run the requested action.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'review_team_assignments',
    localizationKey: 'errors.agents.permission_denied',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Agent không có quyền thực thi' : 'Agent Permission Denied',
      reason:
        isVietnameseLocale(locale)
          ? 'Vai trò Agent hiện tại chưa được cấp phép cho thao tác này.'
          : 'This agent role does not have permission for that action.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Phê duyệt trực tiếp hoặc điều chỉnh quyền tự chủ của nhóm.'
          : 'Approve the action directly or adjust team autonomy settings.',
    }),
  },

  missing_vision_capability: {
    code: 'missing_vision_capability',
    owningSystem: 'agents.tools',
    actualCause: 'Selected model does not support vision/image inspection.',
    resourceCategory: 'model_capability',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'switch_ai_account',
    localizationKey: 'errors.ai.missing_vision_capability',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Model chưa hỗ trợ Thị giác (Vision)' : 'Model Lacks Vision Support',
      reason:
        isVietnameseLocale(locale)
          ? 'Tác vụ này cần model hỗ trợ phân tích hình ảnh (Vision), nhưng model đang chọn không hỗ trợ.'
          : 'This task requires image analysis, which the selected model does not support.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chọn một mô hình đa phương thức (hỗ trợ Vision) để tiếp tục.'
          : 'Switch to a multimodal model with vision support.',
    }),
  },

  parent_not_found: {
    code: 'parent_not_found',
    owningSystem: 'agents.delegation',
    actualCause: 'Parent agent task does not exist.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'retry',
    localizationKey: 'errors.agents.delegation_parent_missing',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Không thể ủy quyền Tác vụ con' : 'Cannot Delegate Sub-Task',
      reason:
        isVietnameseLocale(locale)
          ? 'Không tìm thấy tác vụ gốc để phân rã cho Sub-Agent.'
          : 'The parent task required for sub-agent delegation could not be found.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Thử chạy lại tác vụ chính từ bảng Dự án.'
          : 'Retry the parent workflow from the project workspace.',
    }),
  },

  max_nesting_depth_exceeded: {
    code: 'max_nesting_depth_exceeded',
    owningSystem: 'agents.delegation',
    actualCause: 'Sub-agent delegation nesting limit reached.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.agents.max_nesting_depth_exceeded',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Đã đạt giới hạn phân cấp Sub-Agent' : 'Sub-Agent Depth Limit Reached',
      reason:
        isVietnameseLocale(locale)
          ? 'Hệ thống giới hạn độ sâu ủy quyền để tránh vòng lặp lãng phí token.'
          : 'Delegation depth is capped to prevent unnecessary token overhead.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Agent hiện tại sẽ hoàn thành trực tiếp bước này.'
          : 'The current agent will complete this step directly.',
    }),
  },

  duplicate_subagent_task: {
    code: 'duplicate_subagent_task',
    owningSystem: 'agents.delegation',
    actualCause: 'Identical sub-agent task is already queued or running.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'none',
    localizationKey: 'errors.agents.duplicate_subagent_task',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Tác vụ Sub-Agent đã được lên lịch' : 'Sub-Agent Task Already Scheduled',
      reason:
        isVietnameseLocale(locale)
          ? 'Một Sub-Agent khác đã nhận tác vụ tương tự nên hệ thống không tạo bản trùng.'
          : 'An identical sub-agent task is already scheduled, preventing duplicate work.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Chờ Sub-Agent hiện tại hoàn tất.'
          : 'Wait for the existing sub-agent task to finish.',
    }),
  },

  recursion_cycle_detected: {
    code: 'recursion_cycle_detected',
    owningSystem: 'agents.delegation',
    actualCause: 'Circular delegation dependency detected.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'none',
    localizationKey: 'errors.agents.recursion_cycle_detected',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Phát hiện vòng lặp phụ thuộc' : 'Circular Delegation Blocked',
      reason:
        isVietnameseLocale(locale)
          ? 'Hệ thống đã chặn vòng lặp ủy quyền giữa các Sub-Agent.'
          : 'A circular dependency between sub-agents was automatically prevented.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Các tác vụ hợp lệ còn lại vẫn tiếp tục bình thường.'
          : 'Remaining valid tasks will continue normally.',
    }),
  },

  max_subagents_exceeded: {
    code: 'max_subagents_exceeded',
    owningSystem: 'agents.delegation',
    actualCause: 'Maximum simultaneous sub-agents per wave reached.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'info',
    suggestedAction: 'review_team_assignments',
    localizationKey: 'errors.agents.max_subagents_exceeded',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Đạt giới hạn Sub-Agent đồng thời' : 'Sub-Agent Capacity Reached',
      reason:
        isVietnameseLocale(locale)
          ? 'Số lượng Sub-Agent hoạt động song song đã đạt giới hạn tối đa.'
          : 'The maximum number of concurrent sub-agents is currently active.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Các tác vụ kế tiếp sẽ tự chạy khi có Sub-Agent hoàn tất.'
          : 'Queued sub-tasks will start automatically as active sub-agents finish.',
    }),
  },

  upstream_dependency_failed: {
    code: 'upstream_dependency_failed',
    owningSystem: 'agents.delegation',
    actualCause: 'A required upstream task did not complete successfully.',
    resourceCategory: 'agent_capacity',
    budgetCategory: 'none',
    severity: 'warning',
    suggestedAction: 'open_development',
    localizationKey: 'errors.agents.upstream_dependency_failed',
    format: (locale) => ({
      title: isVietnameseLocale(locale) ? 'Bước tiền đề chưa hoàn tất' : 'Prerequisite Step Incomplete',
      reason:
        isVietnameseLocale(locale)
          ? 'Tác vụ này chưa thể chạy vì một bước phụ thuộc phía trước chưa hoàn thành.'
          : 'This task cannot start because a required upstream step has not completed.',
      resolution:
        isVietnameseLocale(locale)
          ? 'Xử lý bước đang bị chặn phía trước để tiếp tục chuỗi công việc.'
          : 'Resolve the blocked upstream step so the workflow can proceed.',
    }),
  },
};

/**
 * Normalizes raw dynamic codes like `subscription_status:expired` or `account_status:disabled`
 * into canonical catalog keys.
 */
export function normalizeErrorCode(rawCode: string): string {
  const trimmed = rawCode.trim();
  if (!trimmed) return 'unknown_error';
  if (trimmed.startsWith('subscription_status:')) return 'subscription_inactive';
  if (trimmed.startsWith('account_status:')) return 'account_inactive';
  if (trimmed.startsWith('requires_') && trimmed.endsWith('_approval')) {
    return trimmed === 'requires_manual_approval'
      ? 'requires_manual_approval'
      : 'requires_approval_based_approval';
  }
  return trimmed;
}

const SNAKE_CASE_TOKEN_RE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+(?::[a-z0-9_]+)?$/;
const EMBEDDED_SNAKE_CODE_RE = /\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g;

export function isRawMachineCode(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (SNAKE_CASE_TOKEN_RE.test(trimmed)) return true;
  // Also catch comma-separated lists of snake_case codes like "weekly_quota_insufficient, project_budget_too_low"
  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  return parts.length > 0 && parts.every((p) => SNAKE_CASE_TOKEN_RE.test(p));
}

export function buildUnknownFallbackMessage(
  rawCode: string,
  locale: Locale,
  issue?: StructuredValidationIssue
): PlayerFacingErrorMessage {
  const isVi = isVietnameseLocale(locale);
  const title = isVi ? 'Không thể thực hiện' : 'Action Unavailable';
  const reason = isVi
    ? 'Thao tác chưa thể hoàn tất ngay lúc này.'
    : 'The operation could not be completed right now.';
  const resolution = isVi
    ? 'Vui lòng kiểm tra lại điều kiện tài nguyên và thử lại.'
    : 'Please review the current requirements and try again.';
  return {
    code: rawCode || 'unknown_error',
    title,
    reason,
    resolution,
    fullMessage: `${reason} ${resolution}`,
    severity: issue?.severity ?? 'warning',
    suggestedAction: issue?.suggestedAction ?? 'retry',
    actionLabel: getSuggestedActionLabel(issue?.suggestedAction ?? 'retry', locale),
    resourceCategory: issue?.resourceCategory ?? 'system',
    budgetCategory: issue?.budgetCategory ?? 'none',
    localizationKey: 'errors.system.unknown',
    issue,
  };
}

/**
 * Translates a canonical error code or StructuredValidationIssue into a complete,
 * localized, player-facing message. Never returns raw snake_case identifiers.
 */
export function resolvePlayerFacingError(
  codeOrIssue: string | StructuredValidationIssue,
  locale: Locale,
  contextOverride?: Partial<StructuredValidationIssue>
): PlayerFacingErrorMessage {
  const issue: StructuredValidationIssue | undefined =
    typeof codeOrIssue === 'string'
      ? contextOverride
        ? {
            code: codeOrIssue,
            owningSystem: contextOverride.owningSystem ?? 'system',
            resourceCategory: contextOverride.resourceCategory ?? 'system',
            budgetCategory: contextOverride.budgetCategory ?? 'none',
            retryable: contextOverride.retryable ?? true,
            suggestedAction: contextOverride.suggestedAction ?? 'none',
            severity: contextOverride.severity ?? 'warning',
            ...contextOverride,
          }
        : undefined
      : { ...codeOrIssue, ...(contextOverride ?? {}) };

  const rawCode = typeof codeOrIssue === 'string' ? codeOrIssue : codeOrIssue.code;
  const normalized = normalizeErrorCode(rawCode);
  const entry = ERROR_CATALOG[normalized];

  if (!entry) {
    return buildUnknownFallbackMessage(rawCode, locale, issue);
  }

  const formatted = entry.format(locale, issue);
  const suggestedAction = issue?.suggestedAction ?? entry.suggestedAction;
  const secondaryAction = entry.secondaryAction;

  return {
    code: entry.code,
    title: formatted.title,
    reason: formatted.reason,
    resolution: formatted.resolution,
    fullMessage: `${formatted.reason} ${formatted.resolution}`.trim(),
    severity: issue?.severity ?? entry.severity,
    suggestedAction,
    actionLabel: getSuggestedActionLabel(suggestedAction, locale),
    secondaryAction,
    secondaryActionLabel: secondaryAction
      ? getSuggestedActionLabel(secondaryAction, locale)
      : undefined,
    resourceCategory: issue?.resourceCategory ?? entry.resourceCategory,
    budgetCategory: issue?.budgetCategory ?? entry.budgetCategory,
    localizationKey: entry.localizationKey,
    issue,
  };
}

/**
 * Safety net for ANY UI surface (toasts, banners, logs, chat, modals):
 * - If passed a StructuredValidationIssue, resolves directly via catalog.
 * - If passed a single raw snake_case code or comma-separated list of codes, translates all of them cleanly.
 * - If passed an already human-readable localized sentence, strips any embedded parenthesized snake_case codes
 *   like `Paused (insufficient_prepaid_credits): ...` so players NEVER see raw identifiers.
 */
export function sanitizeErrorForPlayer(
  rawOrIssue: string | StructuredValidationIssue | null | undefined,
  locale: Locale,
  contextOverride?: Partial<StructuredValidationIssue>
): PlayerFacingErrorMessage {
  if (!rawOrIssue) {
    return buildUnknownFallbackMessage('unknown_error', locale);
  }
  if (typeof rawOrIssue !== 'string') {
    return resolvePlayerFacingError(rawOrIssue, locale, contextOverride);
  }
  const trimmed = rawOrIssue.trim();
  if (!trimmed) {
    return buildUnknownFallbackMessage('unknown_error', locale);
  }

  // Case 1: Single raw snake_case code
  if (SNAKE_CASE_TOKEN_RE.test(trimmed)) {
    return resolvePlayerFacingError(trimmed, locale, contextOverride);
  }

  // Case 2: Comma-separated list of raw snake_case codes (e.g. from preflight blockers)
  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1 && parts.every((p) => SNAKE_CASE_TOKEN_RE.test(p))) {
    const resolved = parts.map((code) => resolvePlayerFacingError(code, locale, contextOverride));
    const primary = resolved[0];
    const extraReasons = resolved.slice(1).map((r) => r.reason);
    const combinedReason = [primary.reason, ...extraReasons].join(' ');
    return {
      ...primary,
      reason: combinedReason,
      fullMessage: `${combinedReason} ${primary.resolution}`.trim(),
    };
  }

  // Case 3: Legacy strings like "Paused (insufficient_prepaid_credits): ..."
  const pausedMatch = /^Paused\s*\(([a-z0-9_]+)\):\s*(.+)$/i.exec(trimmed);
  if (pausedMatch) {
    const embeddedCode = pausedMatch[1];
    const resolved = resolvePlayerFacingError(embeddedCode, locale, contextOverride);
    return resolved;
  }

  // Case 4: Human-readable string that might still contain an accidental snake_case token
  const cleanedText = trimmed.replace(EMBEDDED_SNAKE_CODE_RE, (token) => {
    const norm = normalizeErrorCode(token);
    if (ERROR_CATALOG[norm]) {
      return ERROR_CATALOG[norm].format(locale, contextOverride).title;
    }
    return token;
  });

  const isVi = isVietnameseLocale(locale);
  return {
    code: 'human_message',
    title: isVi ? 'Không thể thực hiện' : 'Action Unavailable',
    reason: cleanedText,
    resolution: '',
    fullMessage: cleanedText,
    severity: contextOverride?.severity ?? 'warning',
    suggestedAction: contextOverride?.suggestedAction ?? 'none',
    actionLabel: contextOverride?.suggestedAction
      ? getSuggestedActionLabel(contextOverride.suggestedAction, locale)
      : undefined,
    resourceCategory: contextOverride?.resourceCategory ?? 'system',
    budgetCategory: contextOverride?.budgetCategory ?? 'none',
    localizationKey: 'errors.custom',
  };
}

/**
 * Convenience helper returning a crisp single-line/short localized message string.
 */
export function formatErrorCodeForPlayer(
  rawOrIssue: string | StructuredValidationIssue | null | undefined,
  locale: Locale,
  contextOverride?: Partial<StructuredValidationIssue>
): string {
  return sanitizeErrorForPlayer(rawOrIssue, locale, contextOverride).fullMessage;
}
