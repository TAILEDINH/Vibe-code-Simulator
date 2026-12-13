import {
  Armchair,
  Building2,
  Cpu,
  Flower2,
  Hammer,
  Lightbulb,
  type LucideIcon,
} from 'lucide-react';
import { OFFICE_ITEM_CATALOG } from '../../core/office/officeCatalog';
import type {
  BuildToolCategory,
  OfficeItemSpec,
  VirtualDepartmentId,
} from '../../core/office/officeTypes';

export type BuildNavCategoryId =
  | 'structure'
  | 'furniture'
  | 'equipment'
  | 'lighting_utils'
  | 'decor'
  | 'rooms';

export type BuildCatalogFilterMode = 'all' | 'functional' | 'cosmetic';
export type BuildCatalogSortMode = 'default' | 'price_asc' | 'price_desc';

export interface BuildNavCategoryMeta {
  id: BuildNavCategoryId;
  icon: LucideIcon;
  accentHex: string;
  labelEn: string;
  labelVi: string;
  titleEn: string;
  titleVi: string;
}

export const BUILD_NAV_CATEGORIES: BuildNavCategoryMeta[] = [
  {
    id: 'structure',
    icon: Hammer,
    accentHex: '#38BDF8',
    labelEn: 'Build',
    labelVi: 'Kiến trúc',
    titleEn: 'Structure & Floor Plan',
    titleVi: 'Kiến trúc & Mặt bằng',
  },
  {
    id: 'furniture',
    icon: Armchair,
    accentHex: '#A78BFA',
    labelEn: 'Furnish',
    labelVi: 'Nội thất',
    titleEn: 'Desks, Chairs & Seating',
    titleVi: 'Bàn, Ghế & Nội thất',
  },
  {
    id: 'equipment',
    icon: Cpu,
    accentHex: '#34D399',
    labelEn: 'Tech',
    labelVi: 'Thiết bị',
    titleEn: 'Workstations & Studio Tech',
    titleVi: 'Trạm AI & Thiết bị chuyên dụng',
  },
  {
    id: 'lighting_utils',
    icon: Lightbulb,
    accentHex: '#FBBF24',
    labelEn: 'Lights',
    labelVi: 'Đèn & Tiện',
    titleEn: 'Lighting & Utilities',
    titleVi: 'Chiếu sáng & Tiện ích',
  },
  {
    id: 'decor',
    icon: Flower2,
    accentHex: '#4ADE80',
    labelEn: 'Decor',
    labelVi: 'Trang trí',
    titleEn: 'Plants & Studio Decor',
    titleVi: 'Cây xanh & Trang trí',
  },
  {
    id: 'rooms',
    icon: Building2,
    accentHex: '#60A5FA',
    labelEn: 'Rooms',
    labelVi: 'Phòng ban',
    titleEn: 'Rooms & Departments',
    titleVi: 'Quản lý Phòng & Ban',
  },
];

export function mapToolOrItemCategoryToNav(
  category: OfficeItemSpec['category'] | BuildToolCategory
): BuildNavCategoryId {
  switch (category) {
    case 'furniture':
      return 'furniture';
    case 'workstations':
    case 'equipment':
      return 'equipment';
    case 'lighting':
    case 'utilities':
      return 'lighting_utils';
    case 'plants_decor':
      return 'decor';
    case 'inspect_move':
      return 'rooms';
    default:
      return 'structure';
  }
}

export function getItemsForNavCategory(navCategory: BuildNavCategoryId): OfficeItemSpec[] {
  if (navCategory === 'structure' || navCategory === 'rooms') return [];
  return OFFICE_ITEM_CATALOG.filter(
    (item) => mapToolOrItemCategoryToNav(item.category) === navCategory
  );
}

export interface FilterCatalogOptions {
  navCategory: BuildNavCategoryId;
  searchQuery: string;
  filterMode: BuildCatalogFilterMode;
  departmentFilter: VirtualDepartmentId | 'all';
  sortMode: BuildCatalogSortMode;
}

export function filterAndSortCatalogItems(opts: FilterCatalogOptions): OfficeItemSpec[] {
  const q = opts.searchQuery.trim().toLowerCase();
  let items = q
    ? [...OFFICE_ITEM_CATALOG]
    : getItemsForNavCategory(opts.navCategory);

  if (q) {
    items = items.filter((item) => {
      const hay = `${item.id} ${item.nameEn} ${item.nameVi} ${item.descriptionEn} ${item.descriptionVi} ${item.category} ${item.subGroup}`.toLowerCase();
      return hay.includes(q);
    });
  }

  if (opts.filterMode === 'functional') {
    items = items.filter((i) => i.kind !== 'decoration');
  } else if (opts.filterMode === 'cosmetic') {
    items = items.filter((i) => i.kind === 'decoration');
  }

  if (opts.departmentFilter !== 'all') {
    const dept = opts.departmentFilter;
    items = items.filter(
      (i) =>
        !i.preferredDepartments ||
        i.preferredDepartments.length === 0 ||
        i.preferredDepartments.includes(dept)
    );
  }

  if (opts.sortMode === 'price_asc') {
    items = [...items].sort((a, b) => a.cost - b.cost);
  } else if (opts.sortMode === 'price_desc') {
    items = [...items].sort((a, b) => b.cost - a.cost);
  }

  return items;
}

export function formatItemCompactStat(item: OfficeItemSpec, isVi: boolean): string {
  const parts: string[] = [];
  const fx = item.effects;
  if (fx.workstationSlots) {
    parts.push(`+${fx.workstationSlots} ${isVi ? 'chỗ AI' : 'seat'}`);
  }
  if (fx.speedBonusPct) {
    parts.push(`+${fx.speedBonusPct}% ${isVi ? 'tốc độ' : 'spd'}`);
  }
  if (fx.qualityBonus) {
    parts.push(`+${fx.qualityBonus} QA`);
  }
  if (fx.reworkReductionPct) {
    parts.push(`-${fx.reworkReductionPct}% ${isVi ? 'lỗi' : 'rework'}`);
  }
  if (fx.quotaEfficiencyPct) {
    parts.push(`+${fx.quotaEfficiencyPct}% quota`);
  }
  if (fx.opsEfficiencyPct) {
    parts.push(`+${fx.opsEfficiencyPct}% ops`);
  }
  if (fx.revenueBonusPct) {
    parts.push(`+${fx.revenueBonusPct}% rev`);
  }
  if (fx.maxConcurrentBonus) {
    parts.push(`+${fx.maxConcurrentBonus} ${isVi ? 'song song' : 'slots'}`);
  }
  if (parts.length === 0) {
    if (item.isDeskSurface) return isVi ? 'Mặt bàn đặt PC' : 'Desk surface';
    if (item.isChair) return isVi ? 'Ghế ngồi làm việc' : 'Work seating';
    if (item.isComputer) return isVi ? 'Đặt lên bàn' : 'Desk-top PC';
    return isVi ? 'Trang trí studio' : 'Studio decor';
  }
  return parts.slice(0, 2).join(' · ');
}
