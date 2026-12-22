import {
  Armchair,
  Building2,
  Cpu,
  DoorClosed,
  Lamp,
  Leaf,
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
  | 'rooms'
  | 'furniture'
  | 'equipment'
  | 'lighting_utils'
  | 'decor';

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
    icon: Building2,
    accentHex: '#38BDF8',
    labelEn: 'Build',
    labelVi: 'Kiến trúc',
    titleEn: 'Structure, Walls & Floors',
    titleVi: 'Kiến trúc, Tường & Sàn',
  },
  {
    id: 'rooms',
    icon: DoorClosed,
    accentHex: '#A78BFA',
    labelEn: 'Rooms',
    labelVi: 'Phòng',
    titleEn: 'Rooms & Departments',
    titleVi: 'Phòng & Phòng ban',
  },
  {
    id: 'furniture',
    icon: Armchair,
    accentHex: '#F59E0B',
    labelEn: 'Furniture',
    labelVi: 'Nội thất',
    titleEn: 'Desks, Chairs & Workstations',
    titleVi: 'Bàn, Ghế & Trạm làm việc',
  },
  {
    id: 'equipment',
    icon: Cpu,
    accentHex: '#10B981',
    labelEn: 'Tech',
    labelVi: 'Thiết bị',
    titleEn: 'Computers & Studio Tech',
    titleVi: 'Máy tính & Thiết bị Studio',
  },
  {
    id: 'lighting_utils',
    icon: Lamp,
    accentHex: '#FBBF24',
    labelEn: 'Utils',
    labelVi: 'Tiện ích',
    titleEn: 'Lighting & Utilities',
    titleVi: 'Ánh sáng & Tiện ích',
  },
  {
    id: 'decor',
    icon: Leaf,
    accentHex: '#34D399',
    labelEn: 'Decor',
    labelVi: 'Trang trí',
    titleEn: 'Plants & Studio Decor',
    titleVi: 'Cây xanh & Trang trí',
  },
];

export function mapToolOrItemCategoryToNav(
  category: OfficeItemSpec['category'] | BuildToolCategory
): BuildNavCategoryId {
  switch (category) {
    case 'furniture':
    case 'workstations':
      return 'furniture';
    case 'equipment':
      return 'equipment';
    case 'lighting':
    case 'utilities':
      return 'lighting_utils';
    case 'plants_decor':
      return 'decor';
    case 'room':
    case 'walls':
    case 'doors':
    case 'windows':
    case 'flooring':
      return 'structure';
    default:
      return 'rooms';
  }
}

export interface FilterCatalogOptions {
  navCategory: BuildNavCategoryId;
  searchQuery: string;
  filterMode: BuildCatalogFilterMode;
  departmentFilter: VirtualDepartmentId | 'all';
  sortMode: BuildCatalogSortMode;
}

export function filterAndSortCatalogItems(
  options: FilterCatalogOptions
): OfficeItemSpec[] {
  const query = options.searchQuery.trim().toLowerCase();

  const filtered = OFFICE_ITEM_CATALOG.filter((item) => {
    if (!query) {
      if (mapToolOrItemCategoryToNav(item.category) !== options.navCategory) {
        return false;
      }
    } else {
      const hay = `${item.id} ${item.nameEn} ${item.nameVi} ${item.descriptionEn} ${item.descriptionVi} ${item.subGroup}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    if (options.filterMode === 'functional') {
      if (item.kind === 'decoration') return false;
    } else if (options.filterMode === 'cosmetic') {
      if (item.kind !== 'decoration') return false;
    }

    if (options.departmentFilter !== 'all') {
      const preferred = item.preferredDepartments ?? [];
      if (preferred.length > 0 && !preferred.includes(options.departmentFilter)) {
        return false;
      }
    }

    return true;
  });

  if (options.sortMode === 'price_asc') {
    return [...filtered].sort((a, b) => a.cost - b.cost);
  }
  if (options.sortMode === 'price_desc') {
    return [...filtered].sort((a, b) => b.cost - a.cost);
  }
  return filtered;
}

export function formatItemCompactStat(
  item: OfficeItemSpec,
  isVi: boolean
): string {
  const fx = item.effects;
  const parts: string[] = [];

  if (fx.workstationSlots) {
    parts.push(
      isVi ? `+${fx.workstationSlots} trạm` : `+${fx.workstationSlots} seat`
    );
  }
  if (fx.speedBonusPct) {
    parts.push(`+${fx.speedBonusPct}% ${isVi ? 'tốc độ' : 'speed'}`);
  }
  if (fx.qualityBonus) {
    parts.push(`+${fx.qualityBonus} ${isVi ? 'chất lượng' : 'quality'}`);
  }
  if (fx.reworkReductionPct) {
    parts.push(`-${fx.reworkReductionPct}% ${isVi ? 'lỗi' : 'rework'}`);
  }
  if (fx.quotaEfficiencyPct) {
    parts.push(`+${fx.quotaEfficiencyPct}% ${isVi ? 'quota' : 'quota'}`);
  }
  if (fx.opsEfficiencyPct) {
    parts.push(`+${fx.opsEfficiencyPct}% ${isVi ? 'vận hành' : 'ops'}`);
  }
  if (fx.revenueBonusPct) {
    parts.push(`+${fx.revenueBonusPct}% ${isVi ? 'doanh thu' : 'rev'}`);
  }
  if (fx.maxConcurrentBonus) {
    parts.push(`+${fx.maxConcurrentBonus} ${isVi ? 'slot' : 'slot'}`);
  }

  if (parts.length > 0) {
    return parts.slice(0, 2).join(' · ');
  }

  if (item.isDeskSurface) {
    return isVi ? 'Mặt bàn đặt PC' : 'Desk surface';
  }
  if (item.isChair) {
    return isVi ? 'Ghế trạm làm việc' : 'Workstation chair';
  }
  if (item.isComputer) {
    return isVi ? 'Máy tính làm việc' : 'Workstation PC';
  }
  return isVi ? 'Trang trí Studio' : 'Studio decor';
}
