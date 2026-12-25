import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import type {
  CategoryResearchMetricKind,
  MarketCellState,
  MarketResearchDepth,
  ResearchMetricBreakdownItem,
} from './types';

export interface CategoryResearchTemplate {
  categoryId: StudioIdeaCategory;
  metricKind: CategoryResearchMetricKind;
  titleEn: string;
  titleVi: string;
  preferredIndustryIds: string[];
  defaultIndustryId: string;
  metricHeadingEn: string;
  metricHeadingVi: string;
  unitLabelEn: string;
  unitLabelVi: string;
}

/**
 * Exact data-driven templates for ALL 10 Full Game product categories (`StudioIdeaCategory`).
 * Never renames, removes, or consolidates existing product categories.
 */
export const CATEGORY_RESEARCH_TEMPLATES: Record<StudioIdeaCategory, CategoryResearchTemplate> = {
  website: {
    categoryId: 'website',
    metricKind: 'digitalization',
    titleEn: 'Website Market Analysis',
    titleVi: 'Phân tích Thị trường Website',
    preferredIndustryIds: [
      'website_dev_services',
      'ecommerce_platforms',
      'property_management',
      'rental_management',
      'edtech',
    ],
    defaultIndustryId: 'website_dev_services',
    metricHeadingEn: 'Business Digitalization',
    metricHeadingVi: 'Mức độ Số hóa Doanh nghiệp',
    unitLabelEn: 'businesses',
    unitLabelVi: 'doanh nghiệp',
  },
  mobile_app: {
    categoryId: 'mobile_app',
    metricKind: 'platform_adoption',
    titleEn: 'Mobile App Market Analysis',
    titleVi: 'Phân tích Thị trường App Di động',
    preferredIndustryIds: ['mobile_productivity', 'rental_management', 'edtech', 'ai_productivity_tools'],
    defaultIndustryId: 'mobile_productivity',
    metricHeadingEn: 'Mobile Platform Adoption',
    metricHeadingVi: 'Mức độ Dùng Nền tảng Di động',
    unitLabelEn: 'users',
    unitLabelVi: 'người dùng',
  },
  desktop_software: {
    categoryId: 'desktop_software',
    metricKind: 'workstation_os',
    titleEn: 'Desktop Software Market Analysis',
    titleVi: 'Phân tích Thị trường Phần mềm Desktop',
    preferredIndustryIds: ['accounting_software', 'cybersecurity_software', 'business_automation'],
    defaultIndustryId: 'accounting_software',
    metricHeadingEn: 'Workstation OS Adoption',
    metricHeadingVi: 'Hệ điều hành Máy trạm',
    unitLabelEn: 'workstations',
    unitLabelVi: 'máy trạm',
  },
  game: {
    categoryId: 'game',
    metricKind: 'game_genre_players',
    titleEn: 'Game Market & Player Analysis',
    titleVi: 'Phân tích Thị trường & Người chơi Game',
    preferredIndustryIds: ['mobile_productivity', 'edtech', 'website_dev_services'],
    defaultIndustryId: 'mobile_productivity',
    metricHeadingEn: 'Player Population & Platforms',
    metricHeadingVi: 'Cộng đồng & Nền tảng Người chơi',
    unitLabelEn: 'players',
    unitLabelVi: 'người chơi',
  },
  automation_tool: {
    categoryId: 'automation_tool',
    metricKind: 'automation_readiness',
    titleEn: 'Automation Market Analysis',
    titleVi: 'Phân tích Thị trường Tự động hóa',
    preferredIndustryIds: ['business_automation', 'crm_systems', 'property_management', 'accounting_software'],
    defaultIndustryId: 'business_automation',
    metricHeadingEn: 'Workflow Automation Readiness',
    metricHeadingVi: 'Mức độ Sẵn sàng Tự động hóa',
    unitLabelEn: 'teams',
    unitLabelVi: 'nhóm vận hành',
  },
  marketing_campaign: {
    categoryId: 'marketing_campaign',
    metricKind: 'channel_reach',
    titleEn: 'Marketing Product Analysis',
    titleVi: 'Phân tích Thị trường Marketing',
    preferredIndustryIds: ['ecommerce_platforms', 'crm_systems', 'website_dev_services'],
    defaultIndustryId: 'ecommerce_platforms',
    metricHeadingEn: 'Channel Reach Efficiency',
    metricHeadingVi: 'Hiệu suất Tiếp cận Kênh',
    unitLabelEn: 'advertisers',
    unitLabelVi: 'nhà quảng cáo',
  },
  content_system: {
    categoryId: 'content_system',
    metricKind: 'content_demand',
    titleEn: 'Content System Market Analysis',
    titleVi: 'Phân tích Hệ thống Nội dung',
    preferredIndustryIds: ['edtech', 'ai_productivity_tools', 'ecommerce_platforms'],
    defaultIndustryId: 'edtech',
    metricHeadingEn: 'Publishing & Creator Activity',
    metricHeadingVi: 'Hoạt động Xuất bản & Sáng tạo',
    unitLabelEn: 'creators/teams',
    unitLabelVi: 'nhà sáng tạo/nhóm',
  },
  research_product: {
    categoryId: 'research_product',
    metricKind: 'research_adoption',
    titleEn: 'Research Tool Market Analysis',
    titleVi: 'Phân tích Công cụ Nghiên cứu',
    preferredIndustryIds: ['ai_productivity_tools', 'business_automation', 'cybersecurity_software'],
    defaultIndustryId: 'ai_productivity_tools',
    metricHeadingEn: 'Analyst & Insight Demand',
    metricHeadingVi: 'Nhu cầu Phân tích & Nghiên cứu',
    unitLabelEn: 'analysts',
    unitLabelVi: 'chuyên viên phân tích',
  },
  data_analysis: {
    categoryId: 'data_analysis',
    metricKind: 'data_maturity',
    titleEn: 'Data Analytics Market Analysis',
    titleVi: 'Phân tích Thị trường Phân tích Dữ liệu',
    preferredIndustryIds: ['accounting_software', 'crm_systems', 'business_automation', 'property_management'],
    defaultIndustryId: 'accounting_software',
    metricHeadingEn: 'Data Maturity & BI Adoption',
    metricHeadingVi: 'Trưởng thành Dữ liệu & BI',
    unitLabelEn: 'organizations',
    unitLabelVi: 'tổ chức',
  },
  digital_product: {
    categoryId: 'digital_product',
    metricKind: 'digital_conversion',
    titleEn: 'Digital Product Market Analysis',
    titleVi: 'Phân tích Sản phẩm Số',
    preferredIndustryIds: ['edtech', 'ecommerce_platforms', 'project_management', 'ai_productivity_tools'],
    defaultIndustryId: 'edtech',
    metricHeadingEn: 'Digital Buyer Readiness',
    metricHeadingVi: 'Mức độ Sẵn sàng Mua Sản phẩm Số',
    unitLabelEn: 'buyers',
    unitLabelVi: 'người mua',
  },
};

export const ALL_STUDIO_IDEA_CATEGORIES: readonly StudioIdeaCategory[] = [
  'website',
  'mobile_app',
  'desktop_software',
  'game',
  'automation_tool',
  'marketing_campaign',
  'content_system',
  'research_product',
  'data_analysis',
  'digital_product',
] as const;

export function getCategoryResearchTemplate(
  categoryId: StudioIdeaCategory
): CategoryResearchTemplate {
  return CATEGORY_RESEARCH_TEMPLATES[categoryId] ?? CATEGORY_RESEARCH_TEMPLATES.website;
}

/**
 * Generates mathematically reconciled category-specific metrics directly from the market cell.
 * Guarantees share sums equal 100% and counts stay bounded within `totalPotentialCustomers`.
 */
export function buildCategorySpecificMetrics(params: {
  categoryId: StudioIdeaCategory;
  cell: MarketCellState;
  depth: MarketResearchDepth;
}): {
  kind: CategoryResearchMetricKind;
  titleEn: string;
  titleVi: string;
  breakdown: ResearchMetricBreakdownItem[];
} {
  const tpl = getCategoryResearchTemplate(params.categoryId);
  const total = Math.max(100, Math.round(params.cell.totalPotentialCustomers));
  const sat = Math.max(0.05, Math.min(0.95, params.cell.saturationRatio));
  const demand = Math.max(0.2, Math.min(1.5, params.cell.activeDemandIndex));

  const pct = (part: number) => Math.round((part / total) * 100);

  let breakdown: ResearchMetricBreakdownItem[];
  switch (tpl.metricKind) {
    case 'digitalization': {
      const adopted = Math.round(total * Math.min(0.88, 0.35 + sat * 0.55));
      const nonAdopted = Math.max(0, total - adopted);
      breakdown = [
        { labelEn: 'Digitally Adopted', labelVi: 'Đã số hóa', value: adopted, unit: tpl.unitLabelEn, sharePct: pct(adopted) },
        { labelEn: 'Non-Adopted', labelVi: 'Chưa số hóa', value: nonAdopted, unit: tpl.unitLabelEn, sharePct: pct(nonAdopted) },
      ];
      break;
    }
    case 'platform_adoption': {
      const mobilePrimary = Math.round(total * 0.58);
      const crossPlatform = Math.round(total * 0.28);
      const legacyWebOnly = Math.max(0, total - mobilePrimary - crossPlatform);
      breakdown = [
        { labelEn: 'Mobile-First Users', labelVi: 'Ưu tiên Di động', value: mobilePrimary, unit: tpl.unitLabelEn, sharePct: pct(mobilePrimary) },
        { labelEn: 'Cross-Platform', labelVi: 'Đa nền tảng', value: crossPlatform, unit: tpl.unitLabelEn, sharePct: pct(crossPlatform) },
        { labelEn: 'Desktop/Web Only', labelVi: 'Chỉ Web/Máy tính', value: legacyWebOnly, unit: tpl.unitLabelEn, sharePct: pct(legacyWebOnly) },
      ];
      break;
    }
    case 'game_genre_players': {
      const pcPlayers = Math.round(total * 0.38);
      const mobilePlayers = Math.round(total * 0.44);
      const webPlayers = Math.max(0, total - pcPlayers - mobilePlayers);
      const payingPlayers = Math.round(total * Math.min(0.28, 0.08 + demand * 0.1));
      breakdown = [
        { labelEn: 'Mobile Players', labelVi: 'Người chơi Di động', value: mobilePlayers, unit: tpl.unitLabelEn, sharePct: pct(mobilePlayers) },
        { labelEn: 'PC Players', labelVi: 'Người chơi PC', value: pcPlayers, unit: tpl.unitLabelEn, sharePct: pct(pcPlayers) },
        { labelEn: 'Web Players', labelVi: 'Người chơi Web', value: webPlayers, unit: tpl.unitLabelEn, sharePct: pct(webPlayers) },
        { labelEn: 'Est. Paying Players', labelVi: 'Người chơi trả phí (ước tính)', value: payingPlayers, unit: tpl.unitLabelEn, sharePct: pct(payingPlayers) },
      ];
      break;
    }
    case 'workstation_os': {
      const win = Math.round(total * 0.64);
      const mac = Math.round(total * 0.24);
      const linux = Math.max(0, total - win - mac);
      breakdown = [
        { labelEn: 'Windows Fleet', labelVi: 'Máy Windows', value: win, unit: tpl.unitLabelEn, sharePct: pct(win) },
        { labelEn: 'macOS Fleet', labelVi: 'Máy macOS', value: mac, unit: tpl.unitLabelEn, sharePct: pct(mac) },
        { labelEn: 'Linux / Other', labelVi: 'Linux / Khác', value: linux, unit: tpl.unitLabelEn, sharePct: pct(linux) },
      ];
      break;
    }
    case 'automation_readiness': {
      const automated = Math.round(total * Math.min(0.7, 0.18 + sat * 0.45));
      const partial = Math.round((total - automated) * 0.55);
      const manual = Math.max(0, total - automated - partial);
      breakdown = [
        { labelEn: 'Manual Workflows', labelVi: 'Quy trình Thủ công', value: manual, unit: tpl.unitLabelEn, sharePct: pct(manual) },
        { labelEn: 'Partially Automated', labelVi: 'Tự động Một phần', value: partial, unit: tpl.unitLabelEn, sharePct: pct(partial) },
        { labelEn: 'Fully Automated', labelVi: 'Đã Tự động hóa', value: automated, unit: tpl.unitLabelEn, sharePct: pct(automated) },
      ];
      break;
    }
    default: {
      const ready = Math.round(total * Math.min(0.8, 0.28 + demand * 0.25));
      const evaluating = Math.round((total - ready) * 0.52);
      const unaware = Math.max(0, total - ready - evaluating);
      breakdown = [
        { labelEn: 'Ready Buyers', labelVi: 'Sẵn sàng Mua', value: ready, unit: tpl.unitLabelEn, sharePct: pct(ready) },
        { labelEn: 'Evaluating Options', labelVi: 'Đang Cân nhắc', value: evaluating, unit: tpl.unitLabelEn, sharePct: pct(evaluating) },
        { labelEn: 'Low Awareness', labelVi: 'Chưa Tiếp cận', value: unaware, unit: tpl.unitLabelEn, sharePct: pct(unaware) },
      ];
      break;
    }
  }

  return {
    kind: tpl.metricKind,
    titleEn: tpl.metricHeadingEn,
    titleVi: tpl.metricHeadingVi,
    breakdown: params.depth === 'quick' ? breakdown.slice(0, 2) : breakdown,
  };
}
