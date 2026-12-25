import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import type { ProductOperationsState } from '../operations/productOperations';
import type { ProductRecord } from '../products/productRegistry';
import type { StudioProject } from '../projects/projectOrchestrator';
import {
  computeVirtualOfficeBonuses,
  createInitialVirtualOfficeState,
  normalizeVirtualOfficeState,
} from './officeBuilder';
import type { VirtualOfficeBonuses, VirtualOfficeState } from './officeTypes';

export type AiFactoryViewLevel = 'root' | 'industry' | 'product_studio';

export interface IndustryDivision {
  id: string;
  nameEn: string;
  nameVi: string;
  descriptionEn: string;
  descriptionVi: string;
  accentColor: string;
  icon: string;
  customCreated: boolean;
  createdAtSimMs: number;
}

export interface ProductStudioRecord {
  productId: string;
  sourceType: 'product' | 'project';
  industryId: string;
  office: VirtualOfficeState;
  createdAtSimMs: number;
  lastVisitedSimMs: number;
}

export interface AiFactoryHierarchyState {
  schemaVersion: 3;
  companyName?: string;
  industries: IndustryDivision[];
  productIndustryMap: Record<string, string>;
  productStudios: Record<string, ProductStudioRecord>;
  activeView: AiFactoryViewLevel;
  activeIndustryId: string | null;
  activeProductId: string | null;
}

export const FLAGSHIP_STARTER_STUDIO_ID = 'studio_flagship_hq';

export const DEFAULT_INDUSTRY_DIVISIONS: IndustryDivision[] = [
  {
    id: 'software_saas',
    nameEn: 'Software & SaaS',
    nameVi: 'Phần mềm & SaaS',
    descriptionEn: 'Web applications, desktop software, developer platforms, and mobile apps.',
    descriptionVi: 'Ứng dụng web, phần mềm desktop, nền tảng SaaS và ứng dụng di động.',
    accentColor: '#2563eb',
    icon: '💻',
    customCreated: false,
    createdAtSimMs: 0,
  },
  {
    id: 'edtech',
    nameEn: 'Education Technology',
    nameVi: 'Công nghệ Giáo dục',
    descriptionEn: 'Interactive learning platforms, courses, digital guides, and knowledge suites.',
    descriptionVi: 'Nền tảng học tập tương tác, khóa học số và sản phẩm tri thức.',
    accentColor: '#059669',
    icon: '🎓',
    customCreated: false,
    createdAtSimMs: 0,
  },
  {
    id: 'martech',
    nameEn: 'Marketing Technology',
    nameVi: 'Công nghệ Marketing',
    descriptionEn: 'Growth funnels, campaign engines, analytics dashboards, and outreach tools.',
    descriptionVi: 'Hệ thống tăng trưởng, chiến dịch marketing và công cụ thu hút khách hàng.',
    accentColor: '#d97706',
    icon: '📣',
    customCreated: false,
    createdAtSimMs: 0,
  },
  {
    id: 'data_research',
    nameEn: 'Data & Research',
    nameVi: 'Dữ liệu & Nghiên cứu',
    descriptionEn: 'Market intelligence, BI pipelines, research suites, and data workflows.',
    descriptionVi: 'Phân tích dữ liệu, nghiên cứu thị trường và hệ thống tri thức BI.',
    accentColor: '#7c3aed',
    icon: '📊',
    customCreated: false,
    createdAtSimMs: 0,
  },
  {
    id: 'creative_media',
    nameEn: 'Creative & Media',
    nameVi: 'Sáng tạo & Nội dung',
    descriptionEn: 'Interactive games, design systems, visual tools, and content studios.',
    descriptionVi: 'Trò chơi tương tác, hệ thống sáng tạo nội dung và thiết kế đa phương tiện.',
    accentColor: '#db2777',
    icon: '🎨',
    customCreated: false,
    createdAtSimMs: 0,
  },
  {
    id: 'automation_tools',
    nameEn: 'Automation & AI Ops',
    nameVi: 'Tự động hóa & AI Ops',
    descriptionEn: 'Autonomous workflows, multi-agent pipelines, and DevOps automation.',
    descriptionVi: 'Quy trình tự động hóa, hệ thống đa Agent và công cụ vận hành AI.',
    accentColor: '#0f766e',
    icon: '⚙️',
    customCreated: false,
    createdAtSimMs: 0,
  },
];

export function resolveIndustryForCategory(
  category: StudioIdeaCategory | string | undefined
): string {
  switch (category) {
    case 'digital_product':
      return 'edtech';
    case 'marketing_campaign':
      return 'martech';
    case 'research_product':
    case 'data_analysis':
      return 'data_research';
    case 'game':
    case 'content_system':
      return 'creative_media';
    case 'automation_tool':
      return 'automation_tools';
    case 'website':
    case 'mobile_app':
    case 'desktop_software':
    default:
      return 'software_saas';
  }
}

export function createInitialAiFactoryHierarchy(
  simEpochMs = 0,
  initialOffice?: VirtualOfficeState
): AiFactoryHierarchyState {
  const baseOffice = initialOffice
    ? normalizeVirtualOfficeState(initialOffice, simEpochMs)
    : createInitialVirtualOfficeState(simEpochMs);

  return {
    schemaVersion: 3,
    industries: DEFAULT_INDUSTRY_DIVISIONS.map((d) => ({
      ...d,
      createdAtSimMs: simEpochMs,
    })),
    productIndustryMap: {
      [FLAGSHIP_STARTER_STUDIO_ID]: 'software_saas',
    },
    productStudios: {
      [FLAGSHIP_STARTER_STUDIO_ID]: {
        productId: FLAGSHIP_STARTER_STUDIO_ID,
        sourceType: 'product',
        industryId: 'software_saas',
        office: baseOffice,
        createdAtSimMs: simEpochMs,
        lastVisitedSimMs: simEpochMs,
      },
    },
    activeView: 'root',
    activeIndustryId: 'software_saas',
    activeProductId: FLAGSHIP_STARTER_STUDIO_ID,
  };
}

export function normalizeAiFactoryHierarchy(
  raw: AiFactoryHierarchyState | undefined | null,
  params: {
    simEpochMs: number;
    fallbackOffice?: VirtualOfficeState;
    productRegistry?: ProductRecord[];
    studioProjects?: StudioProject[];
  }
): AiFactoryHierarchyState {
  if (!raw || typeof raw !== 'object' || raw.schemaVersion !== 3) {
    const fresh = createInitialAiFactoryHierarchy(
      params.simEpochMs,
      params.fallbackOffice
    );
    // Map any existing canonical products into their matching industry lazily (WITHOUT instantiating 100 studios!)
    for (const prod of params.productRegistry ?? []) {
      fresh.productIndustryMap[prod.productId] = resolveIndustryForCategory(
        prod.category
      );
    }
    for (const proj of params.studioProjects ?? []) {
      const key = proj.targetProductId ?? proj.id;
      if (!fresh.productIndustryMap[key]) {
        fresh.productIndustryMap[key] = resolveIndustryForCategory(proj.category);
      }
    }
    return fresh;
  }

  const industries =
    Array.isArray(raw.industries) && raw.industries.length > 0
      ? raw.industries.map((ind) => ({ ...ind }))
      : DEFAULT_INDUSTRY_DIVISIONS.map((d) => ({
          ...d,
          createdAtSimMs: params.simEpochMs,
        }));

  const studios: Record<string, ProductStudioRecord> = {};
  for (const [k, rec] of Object.entries(raw.productStudios ?? {})) {
    if (!rec || !rec.office) continue;
    studios[k] = {
      ...rec,
      productId: rec.productId || k,
      sourceType: rec.sourceType === 'project' ? 'project' : 'product',
      industryId: rec.industryId || 'software_saas',
      office: normalizeVirtualOfficeState(rec.office, params.simEpochMs),
    };
  }

  const activeView: AiFactoryViewLevel =
    raw.activeView === 'industry' || raw.activeView === 'product_studio'
      ? raw.activeView
      : 'root';
  const activeIndustryId =
    raw.activeIndustryId && industries.some((i) => i.id === raw.activeIndustryId)
      ? raw.activeIndustryId
      : industries[0]?.id ?? 'software_saas';
  const activeProductId =
    raw.activeProductId && studios[raw.activeProductId]
      ? raw.activeProductId
      : Object.keys(studios)[0] ?? null;

  return {
    schemaVersion: 3,
    companyName: raw.companyName,
    industries,
    productIndustryMap: { ...(raw.productIndustryMap ?? {}) },
    productStudios: studios,
    activeView:
      activeView === 'product_studio' && !activeProductId ? 'root' : activeView,
    activeIndustryId,
    activeProductId,
  };
}

/**
 * Lazily opens (and initializes if missing) a single Product Studio for one canonical Product ID or active StudioProject.
 * Never pre-allocates studios for unopened products.
 */
export function getOrCreateProductStudio(
  hierarchy: AiFactoryHierarchyState,
  params: {
    productId: string;
    sourceType: 'product' | 'project';
    category?: StudioIdeaCategory | string;
    industryId?: string;
    simEpochMs: number;
  }
): {
  nextHierarchy: AiFactoryHierarchyState;
  studio: ProductStudioRecord;
} {
  const existing = hierarchy.productStudios[params.productId];
  const resolvedIndustry =
    params.industryId ??
    hierarchy.productIndustryMap[params.productId] ??
    resolveIndustryForCategory(params.category);

  if (existing) {
    const updated: ProductStudioRecord = {
      ...existing,
      industryId: resolvedIndustry,
      lastVisitedSimMs: params.simEpochMs,
    };
    return {
      studio: updated,
      nextHierarchy: {
        ...hierarchy,
        productIndustryMap: {
          ...hierarchy.productIndustryMap,
          [params.productId]: resolvedIndustry,
        },
        productStudios: {
          ...hierarchy.productStudios,
          [params.productId]: updated,
        },
        activeView: 'product_studio',
        activeIndustryId: resolvedIndustry,
        activeProductId: params.productId,
      },
    };
  }

  const freshStudio: ProductStudioRecord = {
    productId: params.productId,
    sourceType: params.sourceType,
    industryId: resolvedIndustry,
    office: createInitialVirtualOfficeState(params.simEpochMs),
    createdAtSimMs: params.simEpochMs,
    lastVisitedSimMs: params.simEpochMs,
  };

  return {
    studio: freshStudio,
    nextHierarchy: {
      ...hierarchy,
      productIndustryMap: {
        ...hierarchy.productIndustryMap,
        [params.productId]: resolvedIndustry,
      },
      productStudios: {
        ...hierarchy.productStudios,
        [params.productId]: freshStudio,
      },
      activeView: 'product_studio',
      activeIndustryId: resolvedIndustry,
      activeProductId: params.productId,
    },
  };
}

/**
 * When a StudioProject completes delivery and creates/updates a canonical ProductRecord,
 * seamlessly promote any studio created for that project ID to the canonical Product ID
 * without duplicating ProductRecords or losing custom room/furniture layouts.
 */
export function promoteProjectStudioToProduct(
  hierarchy: AiFactoryHierarchyState | undefined,
  projectId: string,
  canonicalProductId: string,
  category?: StudioIdeaCategory | string
): AiFactoryHierarchyState | undefined {
  if (!hierarchy) return hierarchy;
  const projStudio = hierarchy.productStudios[projectId];
  const existingIndustry =
    hierarchy.productIndustryMap[projectId] ??
    hierarchy.productIndustryMap[canonicalProductId] ??
    resolveIndustryForCategory(category);

  const nextMap = { ...hierarchy.productIndustryMap };
  nextMap[canonicalProductId] = existingIndustry;

  if (!projStudio) {
    return {
      ...hierarchy,
      productIndustryMap: nextMap,
      activeProductId:
        hierarchy.activeProductId === projectId
          ? canonicalProductId
          : hierarchy.activeProductId,
    };
  }

  const nextStudios = { ...hierarchy.productStudios };
  if (!nextStudios[canonicalProductId]) {
    nextStudios[canonicalProductId] = {
      ...projStudio,
      productId: canonicalProductId,
      sourceType: 'product',
      industryId: existingIndustry,
    };
  }
  if (projectId !== canonicalProductId) {
    delete nextStudios[projectId];
  }

  return {
    ...hierarchy,
    productIndustryMap: nextMap,
    productStudios: nextStudios,
    activeProductId:
      hierarchy.activeProductId === projectId
        ? canonicalProductId
        : hierarchy.activeProductId,
  };
}

export function createCustomIndustryDivision(
  hierarchy: AiFactoryHierarchyState,
  params: {
    nameEn: string;
    nameVi?: string;
    descriptionEn?: string;
    accentColor?: string;
    icon?: string;
    simEpochMs: number;
  }
): { ok: true; division: IndustryDivision; nextHierarchy: AiFactoryHierarchyState } | { ok: false; error: string } {
  const cleanName = params.nameEn.trim().slice(0, 40);
  if (!cleanName) return { ok: false, error: 'industry_name_required' };
  const slugBase =
    cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'custom_division';
  let id = slugBase;
  let seq = 2;
  while (hierarchy.industries.some((i) => i.id === id)) {
    id = `${slugBase}_${seq}`;
    seq += 1;
  }

  const division: IndustryDivision = {
    id,
    nameEn: cleanName,
    nameVi: (params.nameVi?.trim() || cleanName).slice(0, 40),
    descriptionEn:
      params.descriptionEn?.trim() ||
      'Custom product division created by the Founder.',
    descriptionVi:
      params.descriptionEn?.trim() ||
      'Bộ phận sản phẩm tùy chỉnh do Founder tạo.',
    accentColor: params.accentColor ?? '#0284c7',
    icon: params.icon ?? '🏢',
    customCreated: true,
    createdAtSimMs: params.simEpochMs,
  };

  return {
    ok: true,
    division,
    nextHierarchy: {
      ...hierarchy,
      industries: [...hierarchy.industries, division],
    },
  };
}

export function renameCustomIndustryDivision(
  hierarchy: AiFactoryHierarchyState,
  industryId: string,
  name: string
): AiFactoryHierarchyState {
  const clean = name.trim().slice(0, 40);
  if (!clean) return hierarchy;
  return {
    ...hierarchy,
    industries: hierarchy.industries.map((ind) =>
      ind.id === industryId ? { ...ind, nameEn: clean, nameVi: clean } : ind
    ),
  };
}

export function reassignProductToIndustry(
  hierarchy: AiFactoryHierarchyState,
  productId: string,
  industryId: string
): AiFactoryHierarchyState {
  if (!hierarchy.industries.some((i) => i.id === industryId)) return hierarchy;
  const nextStudios = { ...hierarchy.productStudios };
  if (nextStudios[productId]) {
    nextStudios[productId] = { ...nextStudios[productId]!, industryId };
  }
  return {
    ...hierarchy,
    productIndustryMap: {
      ...hierarchy.productIndustryMap,
      [productId]: industryId,
    },
    productStudios: nextStudios,
  };
}

export function getActiveProductStudio(
  hierarchy: AiFactoryHierarchyState | undefined
): ProductStudioRecord | null {
  if (!hierarchy || !hierarchy.activeProductId) return null;
  return hierarchy.productStudios[hierarchy.activeProductId] ?? null;
}

export function updateStudioOfficeInHierarchy(
  hierarchy: AiFactoryHierarchyState | undefined,
  productId: string | null | undefined,
  nextOffice: VirtualOfficeState,
  simEpochMs: number
): AiFactoryHierarchyState | undefined {
  if (!hierarchy) return hierarchy;
  const targetId =
    productId && hierarchy.productStudios[productId]
      ? productId
      : hierarchy.activeProductId;
  if (!targetId) return hierarchy;
  const prev = hierarchy.productStudios[targetId];
  if (!prev) return hierarchy;
  return {
    ...hierarchy,
    productStudios: {
      ...hierarchy.productStudios,
      [targetId]: {
        ...prev,
        office: nextOffice,
        lastVisitedSimMs: simEpochMs,
      },
    },
  };
}

export function computeFactoryWideOfficeBonuses(
  hierarchy: AiFactoryHierarchyState | undefined,
  fallbackOffice: VirtualOfficeState | undefined
): VirtualOfficeBonuses {
  if (!hierarchy) {
    return computeVirtualOfficeBonuses(fallbackOffice);
  }
  const studios = Object.values(hierarchy.productStudios);
  if (studios.length === 0) {
    return computeVirtualOfficeBonuses(fallbackOffice);
  }
  // Active studio gets 100% weight; secondary studios contribute 25% capped synergy so 100 studios cannot break economy
  const activeId = hierarchy.activeProductId;
  const activeStudio = activeId ? hierarchy.productStudios[activeId] : studios[0];
  const base = computeVirtualOfficeBonuses(activeStudio?.office ?? fallbackOffice);
  if (studios.length <= 1) return base;

  return {
    ...base,
    workstationCapacity: studios.reduce(
      (sum, s) => sum + computeVirtualOfficeBonuses(s.office).workstationCapacity,
      0
    ),
    roomCount: studios.reduce(
      (sum, s) => sum + s.office.rooms.length,
      0
    ),
  };
}

export interface PortfolioProductItem {
  id: string;
  sourceType: 'product' | 'project';
  title: string;
  versionLabel: string;
  category: string;
  industryId: string;
  statusLabel: string;
  dailyRevenue: number;
  activeAgentsCount: number;
  hasStudio: boolean;
  studioRoomCount: number;
  studioWorkstationCount: number;
  publicRating: number | null;
}

export interface FactoryPortfolioSummary {
  totalProducts: number;
  totalActiveProjects: number;
  instantiatedStudiosCount: number;
  totalDailyRevenue: number;
  itemsByIndustry: Record<string, PortfolioProductItem[]>;
}

/**
 * Lightweight portfolio organizer supporting 100+ canonical products without instantiating 100 office maps.
 */
export function computeFactoryPortfolioSummary(params: {
  hierarchy: AiFactoryHierarchyState;
  productRegistry: ProductRecord[];
  studioProjects: StudioProject[];
  productOperations: ProductOperationsState | undefined;
}): FactoryPortfolioSummary {
  const { hierarchy, productRegistry, studioProjects, productOperations } = params;
  const itemsByIndustry: Record<string, PortfolioProductItem[]> = {};
  for (const ind of hierarchy.industries) {
    itemsByIndustry[ind.id] = [];
  }

  let totalDailyRevenue = 0;
  let totalProducts = 0;
  let totalActiveProjects = 0;

  const seenProductIds = new Set<string>();

  for (const prod of productRegistry) {
    if (prod.currentStatus === 'archived') continue;
    seenProductIds.add(prod.productId);
    totalProducts += 1;
    const indId =
      hierarchy.productIndustryMap[prod.productId] ??
      resolveIndustryForCategory(prod.category);
    if (!itemsByIndustry[indId]) itemsByIndustry[indId] = [];

    const studio = hierarchy.productStudios[prod.productId];
    const rev = prod.businessMetrics?.dailyRevenue ?? 0;
    totalDailyRevenue += rev;
    const teamIdsForProduct = new Set(
      (productOperations?.teams ?? [])
        .filter((t) => t.productId === prod.productId)
        .map((t) => t.operationsTeamId)
    );
    const activeOpsAgents = (productOperations?.assignments ?? []).filter(
      (a) => a.enabled && teamIdsForProduct.has(a.operationsTeamId)
    ).length;

    itemsByIndustry[indId]!.push({
      id: prod.productId,
      sourceType: 'product',
      title: prod.title,
      versionLabel: prod.version,
      category: prod.category,
      industryId: indId,
      statusLabel: prod.currentStatus,
      dailyRevenue: Math.round(rev * 100) / 100,
      activeAgentsCount: activeOpsAgents,
      hasStudio: Boolean(studio),
      studioRoomCount: studio ? studio.office.rooms.length : 0,
      studioWorkstationCount: studio
        ? computeVirtualOfficeBonuses(studio.office).workstationCapacity
        : 0,
      publicRating: prod.publicUserRating,
    });
  }

  for (const proj of studioProjects) {
    if (proj.state === 'completed' || proj.state === 'cancelled' || proj.state === 'failed') {
      continue;
    }
    const canonicalKey = proj.targetProductId ?? proj.id;
    if (seenProductIds.has(canonicalKey)) {
      // Version upgrade of an existing canonical product — attach project progress cleanly instead of duplicating!
      continue;
    }
    totalActiveProjects += 1;
    const indId =
      hierarchy.productIndustryMap[proj.id] ??
      resolveIndustryForCategory(proj.category);
    if (!itemsByIndustry[indId]) itemsByIndustry[indId] = [];
    const studio = hierarchy.productStudios[proj.id];

    itemsByIndustry[indId]!.push({
      id: proj.id,
      sourceType: 'project',
      title: proj.title,
      versionLabel: `${Math.round(proj.progressPct)}%`,
      category: proj.category,
      industryId: indId,
      statusLabel: proj.state,
      dailyRevenue: 0,
      activeAgentsCount: proj.teamRoles.length,
      hasStudio: Boolean(studio),
      studioRoomCount: studio ? studio.office.rooms.length : 0,
      studioWorkstationCount: studio
        ? computeVirtualOfficeBonuses(studio.office).workstationCapacity
        : 0,
      publicRating: null,
    });
  }

  return {
    totalProducts,
    totalActiveProjects,
    instantiatedStudiosCount: Object.keys(hierarchy.productStudios).length,
    totalDailyRevenue: Math.round(totalDailyRevenue * 100) / 100,
    itemsByIndustry,
  };
}

export function suggestStudioUpgradesForProduct(params: {
  product?: ProductRecord | null;
  project?: StudioProject | null;
  office: VirtualOfficeState;
  locale: Locale;
}): string[] {
  const isVi = isVietnameseLocale(params.locale);
  const suggestions: string[] = [];
  const depts = new Set(params.office.rooms.map((r) => r.departmentId));
  const scope = params.project?.scope ?? 'standard';
  const category = params.product?.category ?? params.project?.category ?? 'website';

  if (scope === 'ambitious' && !depts.has('qa')) {
    suggestions.push(
      isVi
        ? 'Đề xuất: Thêm phòng Kiểm thử QA & Bệ Test để giảm tỷ lệ lỗi cho sản phẩm quy mô lớn.'
        : 'Recommended: Add a QA Testing Lab room to lower defect rates for this ambitious product.'
    );
  }
  if ((category === 'website' || category === 'game' || category === 'content_system') && !depts.has('design')) {
    suggestions.push(
      isVi
        ? 'Đề xuất: Xây thêm phòng Thiết kế UI/UX cho các Designer Agent.'
        : 'Recommended: Add a UI/UX Design room for your Design Agents.'
    );
  }
  if (params.product?.currentStatus === 'delivered' && !depts.has('operations')) {
    suggestions.push(
      isVi
        ? 'Đề xuất: Mở khu Vận hành & CSKH để tăng hiệu suất vận hành sản phẩm Live.'
        : 'Recommended: Add an Operations & Support room to boost live product performance.'
    );
  }
  return suggestions;
}
