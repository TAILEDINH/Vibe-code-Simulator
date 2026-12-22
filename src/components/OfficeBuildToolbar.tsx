import { isVietnameseLocale } from '../i18n/locales';
import type { Locale } from '../i18n/types';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  DoorOpen,
  Grid3X3,
  Hammer,
  HelpCircle,
  LayoutTemplate,
  MapPin,
  MousePointer2,
  Paintbrush,
  Plus,
  Redo2,
  RotateCw,
  Search,
  Square,
  SquareDashed,
  Undo2,
  X,
} from 'lucide-react';
import { VirtualOfficeWorkforce } from '../core/office/agentWorkplaceMapper';
import {
  DEPARTMENT_REQUIREMENTS,
  DEPARTMENT_REQUIREMENTS_BY_ID,
  FLOOR_MATERIAL_CATALOG,
  OFFICE_ITEMS_BY_ID,
  OFFICE_TEMPLATES,
} from '../core/office/officeCatalog';
import { evaluateRoomReadiness } from '../core/office/officePathfinding';
import {
  BuildToolCategory,
  DOOR_SEGMENT_COST,
  FloorMaterialStyle,
  LAND_EXPANSION_COST_PER_TILE,
  ROOM_TILE_BUILD_COST,
  VIRTUAL_OFFICE_GRID_HEIGHT,
  VIRTUAL_OFFICE_GRID_WIDTH,
  VirtualDepartmentId,
  VirtualOfficeState,
  WALL_SEGMENT_COST,
  WINDOW_SEGMENT_COST,
} from '../core/office/officeTypes';
import { ActiveBuildTool, OfficeBuilderToolState } from '../office25d/spriteTypes';
import { formatCurrency } from '../i18n/format';
import { audioManager } from '../core/audio/audioManager';
import { shortcutManager } from '../core/shortcuts';
import { BuildItemThumbnail } from './build/BuildItemThumbnail';
import {
  BUILD_NAV_CATEGORIES,
  BuildCatalogFilterMode,
  BuildCatalogSortMode,
  BuildNavCategoryId,
  filterAndSortCatalogItems,
  formatItemCompactStat,
  mapToolOrItemCategoryToNav,
} from './build/buildStudioConfig';

export interface OfficeBuildToolbarProps {
  office: VirtualOfficeState;
  workforce: VirtualOfficeWorkforce;
  money: number;
  language: Locale;
  toolState: OfficeBuilderToolState;
  statusMessage?: string | null;
  onSelectCategory: (cat: BuildToolCategory) => void;
  onSelectItem: (itemId: string) => void;
  onSelectTemplate: (templateId: string) => void;
  onSelectFloorStyle: (style: FloorMaterialStyle) => void;
  onSelectRoom?: (roomId: string) => void;
  onRotate: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onExpandPlot: (dir: 'north' | 'south' | 'east' | 'west') => void;
  onOpenBuildGuide?: () => void;
  onCloseBuildMode: () => void;
  debugOverlay?: boolean;
  onToggleDebugOverlay?: () => void;
}

export const OfficeBuildToolbar: React.FC<OfficeBuildToolbarProps> = ({
  office,
  workforce,
  money,
  language,
  toolState,
  statusMessage,
  onSelectCategory,
  onSelectItem,
  onSelectTemplate,
  onSelectFloorStyle,
  onSelectRoom,
  onRotate,
  onUndo,
  onRedo,
  onExpandPlot,
  onOpenBuildGuide,
  onCloseBuildMode,
  debugOverlay = false,
  onToggleDebugOverlay,
}) => {
  const isVi = isVietnameseLocale(language);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [navCategory, setNavCategory] = useState<BuildNavCategoryId>('furniture');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<BuildCatalogFilterMode>('all');
  const [deptFilter, setDeptFilter] = useState<VirtualDepartmentId | 'all'>('all');
  const [sortMode, setSortMode] = useState<BuildCatalogSortMode>('default');
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return shortcutManager.registerHandler('search.focus', () => {
      if (!drawerOpen) {
        setDrawerOpen(true);
        window.setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 0);
        return true;
      }
      const el = searchInputRef.current;
      if (!el) return false;
      el.focus();
      el.select();
      return true;
    });
  }, [drawerOpen]);

  const activeTool: ActiveBuildTool = toolState.activeTool;

  // Keep left nav category aligned if tool changes externally
  useEffect(() => {
    if (activeTool === 'place_item' && toolState.selectedItemId) {
      const spec = OFFICE_ITEMS_BY_ID[toolState.selectedItemId];
      if (spec) {
        setNavCategory(mapToolOrItemCategoryToNav(spec.category));
        setRecentIds((prev) =>
          [spec.id, ...prev.filter((id) => id !== spec.id)].slice(0, 4)
        );
      }
    }
  }, [activeTool, toolState.selectedItemId]);

  const filteredItems = useMemo(
    () =>
      filterAndSortCatalogItems({
        navCategory,
        searchQuery: search,
        filterMode,
        departmentFilter: deptFilter,
        sortMode,
      }),
    [navCategory, search, filterMode, deptFilter, sortMode]
  );

  const b = office.unlockedBounds;
  const gridW = office.gridWidth || VIRTUAL_OFFICE_GRID_WIDTH;
  const gridH = office.gridHeight || VIRTUAL_OFFICE_GRID_HEIGHT;

  const expandCosts = useMemo(() => {
    const stepN = Math.min(2, b.minY);
    const stepS = Math.min(2, gridH - b.maxY);
    const stepW = Math.min(2, b.minX);
    const stepE = Math.min(2, gridW - b.maxX);
    return {
      north: stepN > 0 ? (b.maxX - b.minX) * stepN * LAND_EXPANSION_COST_PER_TILE : null,
      south: stepS > 0 ? (b.maxX - b.minX) * stepS * LAND_EXPANSION_COST_PER_TILE : null,
      west: stepW > 0 ? (b.maxY - b.minY) * stepW * LAND_EXPANSION_COST_PER_TILE : null,
      east: stepE > 0 ? (b.maxY - b.minY) * stepE * LAND_EXPANSION_COST_PER_TILE : null,
    };
  }, [b, gridW, gridH]);

  const activeNavMeta =
    BUILD_NAV_CATEGORIES.find((c) => c.id === navCategory) ?? BUILD_NAV_CATEGORIES[0];

  const isCatalogView =
    search.trim().length > 0 ||
    navCategory === 'furniture' ||
    navCategory === 'equipment' ||
    navCategory === 'lighting_utils' ||
    navCategory === 'decor';

  const handleSelectNav = (id: BuildNavCategoryId) => {
    audioManager.playUi('ui_tab');
    setSearch('');
    if (navCategory === id && drawerOpen) {
      // Keep open when clicking active category; user has explicit collapse button
      setNavCategory(id);
    } else {
      setNavCategory(id);
      setDrawerOpen(true);
    }
    if (id === 'rooms') {
      onSelectCategory('inspect_move');
    } else if (id === 'structure') {
      if (
        activeTool !== 'room' &&
        activeTool !== 'walls' &&
        activeTool !== 'doors' &&
        activeTool !== 'windows' &&
        activeTool !== 'flooring'
      ) {
        onSelectCategory('room');
      }
    }
  };

  const handlePickItem = (itemId: string) => {
    setRecentIds((prev) => [itemId, ...prev.filter((id) => id !== itemId)].slice(0, 4));
    onSelectItem(itemId);
  };

  const cycleSort = () => {
    setSortMode((prev) =>
      prev === 'default' ? 'price_asc' : prev === 'price_asc' ? 'price_desc' : 'default'
    );
  };

  const constructionTools: Array<{
    id: BuildToolCategory;
    icon: typeof MousePointer2;
    en: string;
    vi: string;
    hintEn: string;
    hintVi: string;
  }> = [
    {
      id: 'inspect_move',
      icon: MousePointer2,
      en: 'Select',
      vi: 'Chọn',
      hintEn: 'Select rooms, agents, or objects to edit',
      hintVi: 'Chọn phòng, Agent hoặc vật thể để chỉnh sửa',
    },
    {
      id: 'room',
      icon: SquareDashed,
      en: 'Room',
      vi: 'Vẽ phòng',
      hintEn: `Draw new room (${formatCurrency(ROOM_TILE_BUILD_COST, 'en')}/tile)`,
      hintVi: `Kéo vẽ phòng mới (${formatCurrency(ROOM_TILE_BUILD_COST, 'vi')}/ô)`,
    },
    {
      id: 'walls',
      icon: Square,
      en: 'Wall',
      vi: 'Tường',
      hintEn: `Place or open wall edge (${formatCurrency(WALL_SEGMENT_COST, 'en')})`,
      hintVi: `Dựng hoặc mở tường (${formatCurrency(WALL_SEGMENT_COST, 'vi')})`,
    },
    {
      id: 'doors',
      icon: DoorOpen,
      en: 'Door',
      vi: 'Cửa',
      hintEn: `Place doorway on wall (${formatCurrency(DOOR_SEGMENT_COST, 'en')})`,
      hintVi: `Lắp cửa ra vào (${formatCurrency(DOOR_SEGMENT_COST, 'vi')})`,
    },
    {
      id: 'windows',
      icon: Grid3X3,
      en: 'Window',
      vi: 'Cửa sổ',
      hintEn: `Place glass window (${formatCurrency(WINDOW_SEGMENT_COST, 'en')})`,
      hintVi: `Lắp cửa sổ kính (${formatCurrency(WINDOW_SEGMENT_COST, 'vi')})`,
    },
    {
      id: 'flooring',
      icon: Paintbrush,
      en: 'Floor',
      vi: 'Sàn',
      hintEn: 'Paint room floor material',
      hintVi: 'Sơn đổi chất liệu sàn phòng',
    },
    {
      id: 'demolish',
      icon: Hammer,
      en: 'Sell',
      vi: 'Bán/Xóa',
      hintEn: 'Sell object or demolish room (70% refund)',
      hintVi: 'Bán vật phẩm hoặc phá dỡ (hoàn 70%)',
    },
  ];

  const showRotateControl =
    activeTool === 'place_item' || Boolean(toolState.selectedObjectId);

  return (
    <div className="build-studio-chrome" data-testid="office-build-toolbar">
      {/* TOP-CENTER COMPACT CONSTRUCTION TOOLSTRIP */}
      <div
        className="build-top-toolstrip"
        data-testid="build-studio-toolstrip"
        role="toolbar"
        aria-label={isVi ? 'Công cụ Xây dựng' : 'Construction Tools'}
      >
        <div className="build-toolstrip-group">
          {constructionTools.map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                data-testid={`build-cat-${tool.id}`}
                className={`build-tool-btn ${active ? 'active' : ''} ${
                  tool.id === 'demolish' ? 'danger-tool' : ''
                }`}
                title={isVi ? tool.hintVi : tool.hintEn}
                onClick={() => {
                  onSelectCategory(tool.id);
                  if (tool.id === 'flooring') {
                    setNavCategory('structure');
                    setDrawerOpen(true);
                  }
                }}
              >
                <Icon size={14} />
                <span>{isVi ? tool.vi : tool.en}</span>
              </button>
            );
          })}
        </div>

        <div className="build-toolstrip-divider" aria-hidden="true" />

        {/* Contextual Rotate + History + Help + Done */}
        <div className="build-toolstrip-group">
          {showRotateControl && (
            <button
              type="button"
              onClick={onRotate}
              className="build-tool-btn"
              data-testid="build-rotate-btn"
              title={isVi ? 'Xoay 90° (Phím R)' : 'Rotate 90° (Key R)'}
            >
              <RotateCw size={14} />
              <span className="mono">{toolState.previewRotationDeg}°</span>
            </button>
          )}

          <button
            type="button"
            disabled={office.undoStack.length === 0}
            onClick={onUndo}
            data-testid="office-undo-btn"
            className="build-tool-btn icon-only"
            title={isVi ? `Hoàn tác (${office.undoStack.length}) · Ctrl+Z` : `Undo (${office.undoStack.length}) · Ctrl+Z`}
          >
            <Undo2 size={14} />
          </button>

          <button
            type="button"
            disabled={office.redoStack.length === 0}
            onClick={onRedo}
            data-testid="office-redo-btn"
            className="build-tool-btn icon-only"
            title={isVi ? `Làm lại (${office.redoStack.length}) · Ctrl+Y` : `Redo (${office.redoStack.length}) · Ctrl+Y`}
          >
            <Redo2 size={14} />
          </button>

          {onToggleDebugOverlay && (
            <button
              type="button"
              data-testid="room-debug-overlay-btn"
              onClick={onToggleDebugOverlay}
              className={`build-tool-btn icon-only ${debugOverlay ? 'active' : ''}`}
              title={isVi ? 'Lớp lưới kiểm tra 32×32' : '32×32 Spatial Grid Overlay'}
            >
              <Compass size={14} />
            </button>
          )}

          {onOpenBuildGuide && (
            <button
              type="button"
              data-testid="build-studio-guide-btn"
              onClick={onOpenBuildGuide}
              className="build-tool-btn icon-only"
              title={isVi ? 'Hướng dẫn Xây dựng Studio' : 'Build Studio Guide'}
            >
              <HelpCircle size={14} color="#38BDF8" />
            </button>
          )}

          <button
            type="button"
            onClick={onCloseBuildMode}
            data-testid="build-studio-done-btn"
            className="btn btn-primary btn-xs"
            style={{ height: 30, padding: '0 12px', marginLeft: 2 }}
          >
            <Check size={14} />
            <span>{isVi ? 'Xong' : 'Done'}</span>
          </button>
        </div>
      </div>

      {/* Transient Placement / Error Toast Banner directly under toolstrip */}
      {statusMessage && (
        <div className="build-status-banner" role="status" aria-live="polite">
          {statusMessage}
        </div>
      )}

      {/* LEFT SIDE: COMPACT VERTICAL CATEGORY RAIL + COLLAPSIBLE VISUAL CATALOG DRAWER */}
      <div className="build-left-workspace">
        {/* Zone A: Compact Vertical Category Navigation Rail */}
        <nav
          className="build-cat-rail"
          data-testid="build-category-rail"
          aria-label={isVi ? 'Danh mục Xây dựng' : 'Build Categories'}
        >
          {BUILD_NAV_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = navCategory === cat.id && drawerOpen;
            return (
              <button
                key={cat.id}
                type="button"
                data-testid={`build-nav-${cat.id}`}
                className={`build-rail-btn ${active ? 'active' : ''}`}
                title={isVi ? cat.titleVi : cat.titleEn}
                onClick={() => handleSelectNav(cat.id)}
              >
                <Icon size={17} color={active ? '#4ADE80' : cat.accentHex} />
                <span>{isVi ? cat.labelVi : cat.labelEn}</span>
              </button>
            );
          })}

          <div style={{ flex: 1 }} />

          <button
            type="button"
            className="build-rail-toggle-btn"
            data-testid={drawerOpen ? 'collapse-build-panel-btn' : 'expand-build-panel-btn'}
            onClick={() => setDrawerOpen((v) => !v)}
            title={
              drawerOpen
                ? isVi
                  ? 'Thu gọn Danh mục để nhìn rõ sàn 32×32'
                  : 'Collapse Catalog for wider map view'
                : isVi
                ? 'Mở Danh mục Xây dựng'
                : 'Open Build Catalog'
            }
          >
            {drawerOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </nav>

        {/* Zone B: Collapsible Visual Object Catalog / Structure / Room Management */}
        {drawerOpen && (
          <section
            className="build-catalog-drawer"
            data-testid="build-catalog-drawer"
            aria-label={isVi ? activeNavMeta.titleVi : activeNavMeta.titleEn}
          >
            {/* Drawer Header */}
            <div className="build-drawer-head">
              <div style={{ minWidth: 0 }}>
                <div className="build-drawer-title">
                  {isVi ? activeNavMeta.titleVi : activeNavMeta.titleEn}
                </div>
                <div className="build-drawer-sub mono">
                  {workforce.assignedCount}/{workforce.totalWorkstations}{' '}
                  {isVi ? 'trạm AI' : 'seats'} · {gridW}×{gridH}
                </div>
              </div>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setDrawerOpen(false)}
                title={isVi ? 'Thu gọn danh mục' : 'Collapse catalog'}
                style={{ width: 26, height: 26 }}
              >
                <ChevronLeft size={14} />
              </button>
            </div>

            {/* Search & Sims/Anno Dual Filter Bar (always available for fast browsing) */}
            <div className="build-catalog-controls">
              <div className="build-search-box" data-shortcut-search-scope="true">
                <Search size={13} color="#94A3B8" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  data-shortcut-search-input="true"
                  data-testid="build-catalog-search"
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && search.length > 0) {
                      e.preventDefault();
                      e.stopPropagation();
                      setSearch('');
                    }
                  }}
                  placeholder={
                    isVi ? 'Tìm bàn, ghế, PC, server...' : 'Search desks, chairs, tech...'
                  }
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="build-search-clear"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              {isCatalogView && (
                <div className="build-filter-row">
                  <div className="build-mini-seg">
                    {(
                      [
                        ['all', isVi ? 'Tất cả' : 'All'],
                        ['functional', isVi ? 'Chức năng' : 'Stats'],
                        ['cosmetic', isVi ? 'Decor' : 'Decor'],
                      ] as const
                    ).map(([m, lbl]) => (
                      <button
                        key={m}
                        type="button"
                        className={filterMode === m ? 'active' : ''}
                        onClick={() => setFilterMode(m)}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className={`build-sort-btn ${sortMode !== 'default' ? 'active' : ''}`}
                    onClick={cycleSort}
                    title={isVi ? 'Sắp xếp theo giá' : 'Sort by price'}
                  >
                    <ArrowDownUp size={11} />
                    <span>
                      {sortMode === 'price_asc'
                        ? '$↑'
                        : sortMode === 'price_desc'
                        ? '$↓'
                        : isVi
                        ? 'Giá'
                        : 'Sort'}
                    </span>
                  </button>
                </div>
              )}

              {isCatalogView && (
                <select
                  aria-label={isVi ? 'Lọc theo phòng ban' : 'Filter by room context'}
                  data-testid="build-dept-filter"
                  value={deptFilter}
                  onChange={(e) =>
                    setDeptFilter(e.target.value as VirtualDepartmentId | 'all')
                  }
                  className="build-dark-select compact"
                >
                  <option value="all">
                    {isVi ? 'Mọi phòng ban (Theo chức năng)' : 'All Rooms (By Function)'}
                  </option>
                  {DEPARTMENT_REQUIREMENTS.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {isVi ? `Phòng: ${dept.nameVi}` : `Room: ${dept.nameEn}`}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Scrollable Body */}
            <div className="build-drawer-scroll">
              {/* Recently Used Quick Strip */}
              {isCatalogView && recentIds.length > 0 && !search.trim() && (
                <div className="build-recent-strip">
                  <div className="build-section-mini-label">
                    {isVi ? 'Dùng gần đây' : 'Recently Used'}
                  </div>
                  <div className="build-recent-chips">
                    {recentIds.map((id) => {
                      const spec = OFFICE_ITEMS_BY_ID[id];
                      if (!spec) return null;
                      const sel =
                        activeTool === 'place_item' && toolState.selectedItemId === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handlePickItem(id)}
                          className={`build-recent-chip ${sel ? 'selected' : ''}`}
                          title={isVi ? spec.nameVi : spec.nameEn}
                        >
                          <BuildItemThumbnail item={spec} size="sm" locale={language} />
                          <span className="build-recent-chip-label">
                            {isVi ? spec.nameVi : spec.nameEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* VIEW 1: OBJECT CATALOG GRID */}
              {isCatalogView && (
                <>
                  {filteredItems.length === 0 ? (
                    <div className="build-empty-state">
                      {isVi
                        ? 'Không có vật phẩm phù hợp bộ lọc.'
                        : 'No items match the current search or filter.'}
                    </div>
                  ) : (
                    <div className="build-item-grid">
                      {filteredItems.map((item) => {
                        const selected =
                          activeTool === 'place_item' &&
                          toolState.selectedItemId === item.id;
                        const affordable = money >= item.cost;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-testid={`build-item-${item.id}`}
                            onClick={() => handlePickItem(item.id)}
                            className={`build-item-card ${selected ? 'selected' : ''} ${
                              !affordable ? 'unaffordable' : ''
                            }`}
                          >
                            <BuildItemThumbnail
                              item={item}
                              size="card"
                              locale={language}
                            />
                            <div className="build-item-name" title={isVi ? item.nameVi : item.nameEn}>
                              {isVi ? item.nameVi : item.nameEn}
                            </div>
                            <div className="build-item-meta">
                              <span
                                className="mono"
                                style={{
                                  fontWeight: 800,
                                  color: affordable ? 'var(--status-success-text)' : 'var(--status-danger-text)',
                                }}
                              >
                                {formatCurrency(item.cost, language)}
                              </span>
                              <span className="mono" style={{ color: 'var(--text-muted)' }}>
                                {item.width}×{item.height}
                              </span>
                            </div>
                            <div className="build-item-stat">
                              {formatItemCompactStat(item, isVi)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* VIEW 2: ROOMS & STRUCTURE (Tools + Floors + Plot + Presets) */}
              {!isCatalogView && navCategory === 'structure' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Architectural Actions */}
                  <div>
                    <div className="build-section-mini-label">
                      {isVi ? 'Công cụ Kiến trúc' : 'Architectural Tools'}
                    </div>
                    <div className="build-struct-grid">
                      {(
                        [
                          {
                            id: 'room' as const,
                            icon: SquareDashed,
                            title: isVi ? 'Vẽ Phòng' : 'Draw Room',
                            meta: `${formatCurrency(ROOM_TILE_BUILD_COST, language)}/${isVi ? 'ô' : 'tile'}`,
                          },
                          {
                            id: 'walls' as const,
                            icon: Square,
                            title: isVi ? 'Tường / Vách' : 'Walls',
                            meta: formatCurrency(WALL_SEGMENT_COST, language),
                          },
                          {
                            id: 'doors' as const,
                            icon: DoorOpen,
                            title: isVi ? 'Cửa ra vào' : 'Doorway',
                            meta: formatCurrency(DOOR_SEGMENT_COST, language),
                          },
                          {
                            id: 'windows' as const,
                            icon: Grid3X3,
                            title: isVi ? 'Cửa sổ Kính' : 'Window',
                            meta: formatCurrency(WINDOW_SEGMENT_COST, language),
                          },
                        ] as const
                      ).map((entry) => {
                        const Icon = entry.icon;
                        const active = activeTool === entry.id;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => onSelectCategory(entry.id)}
                            className={`build-struct-card ${active ? 'selected' : ''}`}
                          >
                            <Icon size={16} color={active ? 'var(--primary)' : 'var(--status-info)'} />
                            <div style={{ fontWeight: 700, fontSize: 12 }}>
                              {entry.title}
                            </div>
                            <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                              {entry.meta}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Floor Materials */}
                  <div>
                    <div className="build-section-mini-label">
                      {isVi ? 'Chất liệu Sàn' : 'Floor Materials'}
                    </div>
                    <div className="build-swatch-grid">
                      {FLOOR_MATERIAL_CATALOG.map((mat) => {
                        const active =
                          activeTool === 'flooring' &&
                          toolState.selectedFloorStyle === mat.id;
                        return (
                          <button
                            key={mat.id}
                            type="button"
                            data-testid={`build-floor-${mat.id}`}
                            onClick={() => onSelectFloorStyle(mat.id)}
                            className={`build-swatch-card ${active ? 'active' : ''}`}
                          >
                            <span
                              className="build-swatch-preview"
                              style={{
                                background: `linear-gradient(135deg, ${mat.primaryHex}, ${mat.secondaryHex})`,
                              }}
                            />
                            <span className="build-swatch-label">
                              {isVi ? mat.nameVi : mat.nameEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Expand Unlocked Bounds inside 32x32 Grid */}
                  <div>
                    <div className="build-section-mini-label">
                      <MapPin size={11} />
                      <span>
                        {isVi
                          ? `Mở rộng Lô (${b.maxX - b.minX}×${b.maxY - b.minY} / ${gridW}×${gridH})`
                          : `Expand Lot (${b.maxX - b.minX}×${b.maxY - b.minY} / ${gridW}×${gridH})`}
                      </span>
                    </div>
                    <div className="build-struct-grid">
                      {(
                        [
                          ['north', isVi ? 'Bắc (+2)' : 'North (+2)'],
                          ['south', isVi ? 'Nam (+2)' : 'South (+2)'],
                          ['west', isVi ? 'Tây (+2)' : 'West (+2)'],
                          ['east', isVi ? 'Đông (+2)' : 'East (+2)'],
                        ] as const
                      ).map(([dir, label]) => {
                        const cost = expandCosts[dir];
                        const disabled = cost === null || money < cost;
                        return (
                          <button
                            key={dir}
                            type="button"
                            disabled={disabled}
                            onClick={() => onExpandPlot(dir)}
                            className="build-struct-card"
                            style={{ opacity: disabled ? 0.5 : 1 }}
                          >
                            <span style={{ fontSize: 11.5, fontWeight: 700 }}>{label}</span>
                            <span className="mono" style={{ fontSize: 10.5, color: 'var(--status-success-text)' }}>
                              {cost === null
                                ? isVi
                                  ? 'Tối đa'
                                  : 'Max'
                                : formatCurrency(cost, language)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Room Templates */}
                  <div>
                    <div className="build-section-mini-label">
                      <LayoutTemplate size={11} />
                      <span>{isVi ? 'Mẫu Phòng Nhanh' : 'Room Templates'}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {OFFICE_TEMPLATES.map((tpl) => {
                        const selected =
                          activeTool === 'apply_template' &&
                          toolState.selectedTemplateId === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => onSelectTemplate(tpl.id)}
                            className={`build-room-list-card ${selected ? 'selected' : ''}`}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
                                {isVi ? tpl.nameVi : tpl.nameEn}
                              </div>
                              <div style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
                                {tpl.width}×{tpl.height} ·{' '}
                                {isVi ? tpl.descriptionVi : tpl.descriptionEn}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW 3: ROOM ASSIGNMENT & MANAGEMENT */}
              {!isCatalogView && navCategory === 'rooms' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    data-testid="rooms-draw-new-btn"
                    onClick={() => onSelectCategory('room')}
                    style={{ width: '100%' }}
                  >
                    <Plus size={14} />
                    <span>{isVi ? 'Vẽ Phòng Mới trên Sàn' : 'Draw New Room'}</span>
                  </button>

                  <div className="build-section-mini-label">
                    {isVi
                      ? `Phòng hiện có (${office.rooms.length})`
                      : `Existing Rooms (${office.rooms.length})`}
                  </div>

                  {office.rooms.length === 0 ? (
                    <div className="build-empty-state">
                      {isVi
                        ? 'Chưa có phòng nào. Nhấn "Vẽ Phòng Mới" rồi kéo trên sàn 32×32.'
                        : 'No rooms built yet. Click "Draw New Room" and drag on the 32×32 lot.'}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {office.rooms.map((rm) => {
                        const dept = DEPARTMENT_REQUIREMENTS_BY_ID[rm.departmentId];
                        const ready = evaluateRoomReadiness(office, rm);
                        const ok =
                          ready.hasAccessibleEntrance &&
                          ready.usableWorkstations >= ready.requiredWorkstations;
                        const isSelected = office.selectedRoomId === rm.id;

                        return (
                          <button
                            key={rm.id}
                            type="button"
                            data-testid={`build-room-row-${rm.id}`}
                            className={`build-room-list-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => {
                              audioManager.playSfx('build_select');
                              onSelectCategory('inspect_move');
                              onSelectRoom?.(rm.id);
                            }}
                          >
                            <span
                              className="build-dept-swatch"
                              style={{
                                backgroundColor: dept?.accentColor ?? 'var(--status-info)',
                                width: 10,
                                height: 10,
                              }}
                            />
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div
                                style={{
                                  fontSize: 12,
                                  fontWeight: 700,
                                  color: 'var(--text-primary)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {rm.customName ||
                                  (isVi ? dept?.nameVi : dept?.nameEn) ||
                                  rm.departmentId}
                              </div>
                              <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
                                {rm.width}×{rm.height} ·{' '}
                                {ready.usableWorkstations}/{ready.requiredWorkstations}{' '}
                                {isVi ? 'trạm' : 'seats'}
                              </div>
                            </div>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                fontSize: 10.5,
                                fontWeight: 700,
                                color: ok ? 'var(--status-success-text)' : 'var(--status-warning-text)',
                                flexShrink: 0,
                              }}
                            >
                              {ok && <CheckCircle2 size={12} />}
                              <span>{ok ? (isVi ? 'OK' : 'Ready') : isVi ? 'Thiếu' : 'Setup'}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
