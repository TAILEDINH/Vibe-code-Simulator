import type { NewsArticleFormat, NewsCategory, TopLevelNewsCategoryId } from './types';

export interface TopLevelNewsCategoryConfig {
  id: TopLevelNewsCategoryId;
  labelEn: string;
  labelVi: string;
  tokenVar: string;
  bgTokenVar: string;
  borderTokenVar: string;
  accentHexLight: string;
  accentHexDark: string;
  legacyCategories: NewsCategory[];
}

export const TOP_LEVEL_NEWS_CATEGORIES: readonly TopLevelNewsCategoryConfig[] = [
  {
    id: 'politics_governance',
    labelEn: 'Politics & Governance',
    labelVi: 'Chính trị & Quản trị',
    tokenVar: 'var(--news-top-politics)',
    bgTokenVar: 'var(--news-top-politics-bg)',
    borderTokenVar: 'var(--news-top-politics-border)',
    accentHexLight: '#2563EB',
    accentHexDark: '#60A5FA',
    legacyCategories: ['politics'],
  },
  {
    id: 'geopolitics_relations',
    labelEn: 'Geopolitics & Relations',
    labelVi: 'Địa chính trị & Đối ngoại',
    tokenVar: 'var(--news-top-geopolitics)',
    bgTokenVar: 'var(--news-top-geopolitics-bg)',
    borderTokenVar: 'var(--news-top-geopolitics-border)',
    accentHexLight: '#4338CA',
    accentHexDark: '#818CF8',
    legacyCategories: ['geopolitics'],
  },
  {
    id: 'war_conflict',
    labelEn: 'War & Armed Conflict',
    labelVi: 'Chiến sự & Xung đột',
    tokenVar: 'var(--news-top-conflict)',
    bgTokenVar: 'var(--news-top-conflict-bg)',
    borderTokenVar: 'var(--news-top-conflict-border)',
    accentHexLight: '#B91C1C',
    accentHexDark: '#F87171',
    legacyCategories: ['conflict'],
  },
  {
    id: 'humanitarian_refugees',
    labelEn: 'Humanitarian & Refugees',
    labelVi: 'Nhân đạo & Tị nạn',
    tokenVar: 'var(--news-top-humanitarian)',
    bgTokenVar: 'var(--news-top-humanitarian-bg)',
    borderTokenVar: 'var(--news-top-humanitarian-border)',
    accentHexLight: '#0F766E',
    accentHexDark: '#2DD4BF',
    legacyCategories: ['humanitarian'],
  },
  {
    id: 'food_agriculture',
    labelEn: 'Food & Agriculture',
    labelVi: 'Lương thực & Nông nghiệp',
    tokenVar: 'var(--news-top-food)',
    bgTokenVar: 'var(--news-top-food-bg)',
    borderTokenVar: 'var(--news-top-food-border)',
    accentHexLight: '#15803D',
    accentHexDark: '#4ADE80',
    legacyCategories: ['food_agriculture'],
  },
  {
    id: 'economy_business',
    labelEn: 'Economy & Business',
    labelVi: 'Kinh tế & Kinh doanh',
    tokenVar: 'var(--news-top-economy)',
    bgTokenVar: 'var(--news-top-economy-bg)',
    borderTokenVar: 'var(--news-top-economy-border)',
    accentHexLight: '#0E7490',
    accentHexDark: '#22D3EE',
    legacyCategories: ['economy', 'business', 'market_competition', 'customer_trends', 'real_estate'],
  },
  {
    id: 'finance_banking',
    labelEn: 'Finance & Banking',
    labelVi: 'Tài chính & Ngân hàng',
    tokenVar: 'var(--news-top-finance)',
    bgTokenVar: 'var(--news-top-finance-bg)',
    borderTokenVar: 'var(--news-top-finance-border)',
    accentHexLight: '#334155',
    accentHexDark: '#94A3B8',
    legacyCategories: ['banking'],
  },
  {
    id: 'technology_ai',
    labelEn: 'Technology & AI',
    labelVi: 'Công nghệ & AI',
    tokenVar: 'var(--news-top-tech)',
    bgTokenVar: 'var(--news-top-tech-bg)',
    borderTokenVar: 'var(--news-top-tech-border)',
    accentHexLight: '#6D28D9',
    accentHexDark: '#A78BFA',
    legacyCategories: ['ai_tech', 'provider_industry'],
  },
  {
    id: 'science_research',
    labelEn: 'Science & Research',
    labelVi: 'Khoa học & Nghiên cứu',
    tokenVar: 'var(--news-top-science)',
    bgTokenVar: 'var(--news-top-science-bg)',
    borderTokenVar: 'var(--news-top-science-border)',
    accentHexLight: '#7E22CE',
    accentHexDark: '#C084FC',
    legacyCategories: ['science_research'],
  },
  {
    id: 'energy_resources',
    labelEn: 'Energy & Resources',
    labelVi: 'Năng lượng & Tài nguyên',
    tokenVar: 'var(--news-top-energy)',
    bgTokenVar: 'var(--news-top-energy-bg)',
    borderTokenVar: 'var(--news-top-energy-border)',
    accentHexLight: '#B45309',
    accentHexDark: '#FBBF24',
    legacyCategories: ['energy_resources'],
  },
  {
    id: 'climate_environment',
    labelEn: 'Climate & Environment',
    labelVi: 'Khí hậu & Môi trường',
    tokenVar: 'var(--news-top-climate)',
    bgTokenVar: 'var(--news-top-climate-bg)',
    borderTokenVar: 'var(--news-top-climate-border)',
    accentHexLight: '#047857',
    accentHexDark: '#34D399',
    legacyCategories: ['climate_environment'],
  },
  {
    id: 'labor_employment',
    labelEn: 'Labor & Employment',
    labelVi: 'Lao động & Việc làm',
    tokenVar: 'var(--news-top-labor)',
    bgTokenVar: 'var(--news-top-labor-bg)',
    borderTokenVar: 'var(--news-top-labor-border)',
    accentHexLight: '#C2410C',
    accentHexDark: '#FB923C',
    legacyCategories: ['labor_employment'],
  },
  {
    id: 'public_health',
    labelEn: 'Public Health',
    labelVi: 'Y tế Cộng đồng',
    tokenVar: 'var(--news-top-health)',
    bgTokenVar: 'var(--news-top-health-bg)',
    borderTokenVar: 'var(--news-top-health-border)',
    accentHexLight: '#0D9488',
    accentHexDark: '#5EEAD4',
    legacyCategories: ['public_health'],
  },
  {
    id: 'cybersecurity',
    labelEn: 'Cybersecurity',
    labelVi: 'An ninh mạng',
    tokenVar: 'var(--news-top-security)',
    bgTokenVar: 'var(--news-top-security-bg)',
    borderTokenVar: 'var(--news-top-security-border)',
    accentHexLight: '#BE123C',
    accentHexDark: '#FB7185',
    legacyCategories: ['security'],
  },
  {
    id: 'regulation_law',
    labelEn: 'Regulation & Law',
    labelVi: 'Pháp lý & Quy định',
    tokenVar: 'var(--news-top-regulation)',
    bgTokenVar: 'var(--news-top-regulation-bg)',
    borderTokenVar: 'var(--news-top-regulation-border)',
    accentHexLight: '#3730A3',
    accentHexDark: '#818CF8',
    legacyCategories: ['regulation'],
  },
  {
    id: 'infrastructure_transport',
    labelEn: 'Infrastructure & Transport',
    labelVi: 'Hạ tầng & Giao thông',
    tokenVar: 'var(--news-top-infra)',
    bgTokenVar: 'var(--news-top-infra-bg)',
    borderTokenVar: 'var(--news-top-infra-border)',
    accentHexLight: '#1D4ED8',
    accentHexDark: '#7DD3FC',
    legacyCategories: ['infrastructure_transport'],
  },
] as const;

export const TOP_LEVEL_NEWS_CATEGORY_BY_ID: Record<
  TopLevelNewsCategoryId,
  TopLevelNewsCategoryConfig
> = Object.fromEntries(
  TOP_LEVEL_NEWS_CATEGORIES.map((c) => [c.id, c])
) as Record<TopLevelNewsCategoryId, TopLevelNewsCategoryConfig>;

const LEGACY_TO_TOP_MAP: Partial<Record<NewsCategory, TopLevelNewsCategoryId>> = {};
for (const cfg of TOP_LEVEL_NEWS_CATEGORIES) {
  for (const leg of cfg.legacyCategories) {
    LEGACY_TO_TOP_MAP[leg] = cfg.id;
  }
}

export function getTopLevelNewsCategoryById(
  id: TopLevelNewsCategoryId
): TopLevelNewsCategoryConfig {
  return TOP_LEVEL_NEWS_CATEGORY_BY_ID[id] ?? TOP_LEVEL_NEWS_CATEGORY_BY_ID.economy_business;
}

export function resolveTopLevelNewsCategory(
  category: NewsCategory,
  explicitTopId?: TopLevelNewsCategoryId
): TopLevelNewsCategoryConfig {
  if (explicitTopId && TOP_LEVEL_NEWS_CATEGORY_BY_ID[explicitTopId]) {
    return TOP_LEVEL_NEWS_CATEGORY_BY_ID[explicitTopId];
  }
  const mapped = LEGACY_TO_TOP_MAP[category] ?? 'economy_business';
  return TOP_LEVEL_NEWS_CATEGORY_BY_ID[mapped];
}

export const NEWS_ARTICLE_FORMAT_LABELS: Record<NewsArticleFormat, { en: string; vi: string }> = {
  breaking_report: { en: 'Breaking Report', vi: 'Bản tin nóng' },
  economic_briefing: { en: 'Economic Briefing', vi: 'Điểm tin kinh tế' },
  industry_analysis: { en: 'Industry Analysis', vi: 'Phân tích ngành' },
  policy_announcement: { en: 'Policy Announcement', vi: 'Công bố chính sách' },
  corporate_announcement: { en: 'Corporate Release', vi: 'Thông cáo doanh nghiệp' },
  humanitarian_update: { en: 'Humanitarian Update', vi: 'Cập nhật nhân đạo' },
  market_outlook: { en: 'Market Outlook', vi: 'Triển vọng thị trường' },
  research_report: { en: 'Research Report', vi: 'Báo cáo nghiên cứu' },
  incident_summary: { en: 'Incident Summary', vi: 'Tổng hợp sự cố' },
  recovery_report: { en: 'Recovery Report', vi: 'Báo cáo phục hồi' },
};
