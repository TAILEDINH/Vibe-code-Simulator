import React, { useMemo, useState } from 'react';
import { VirtualOfficeWorkforce } from '../core/office/agentWorkplaceMapper';
import {
  FLOOR_MATERIAL_CATALOG,
  OFFICE_ITEM_CATALOG,
  OFFICE_ITEMS_BY_ID,
  OFFICE_TEMPLATES,
} from '../core/office/officeCatalog';
import {
  BuildToolCategory,
  DOOR_SEGMENT_COST,
  FloorMaterialStyle,
  LAND_EXPANSION_COST_PER_TILE,
  OfficeItemSpec,
  ROOM_TILE_BUILD_COST,
  VIRTUAL_OFFICE_GRID_HEIGHT,
  VIRTUAL_OFFICE_GRID_WIDTH,
  VirtualOfficeState,
  WALL_SEGMENT_COST,
  WINDOW_SEGMENT_COST,
} from '../core/office/officeTypes';
import { ActiveBuildTool, OfficeBuilderToolState } from '../office25d/spriteTypes';

export interface OfficeBuildToolbarProps {
  office: VirtualOfficeState;
  workforce: VirtualOfficeWorkforce;
  money: number;
  language: 'en' | 'vi';
  toolState: OfficeBuilderToolState;
  statusMessage?: string | null;
  onSelectCategory: (cat: BuildToolCategory) => void;
  onSelectItem: (itemId: string) => void;
  onSelectTemplate: (templateId: string) => void;
  onSelectFloorStyle: (style: FloorMaterialStyle) => void;
  onRotate: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onExpandPlot: (dir: 'north' | 'south' | 'east' | 'west') => void;
  onCloseBuildMode: () => void;
  debugOverlay?: boolean;
  onToggleDebugOverlay?: () => void;
}

const CATEGORIES: Array<{
  id: BuildToolCategory;
  icon: string;
  en: string;
  vi: string;
}> = [
  { id: 'room', icon: '⬜', en: 'Room', vi: 'Vẽ Phòng' },
  { id: 'walls', icon: '🧱', en: 'Walls', vi: 'Tường' },
  { id: 'doors', icon: '🚪', en: 'Doors', vi: 'Cửa Ra Vào' },
  { id: 'windows', icon: '🪟', en: 'Windows', vi: 'Cửa Sổ' },
  { id: 'flooring', icon: '🪵', en: 'Flooring', vi: 'Sàn Nhà' },
  { id: 'furniture', icon: '🪑', en: 'Furniture', vi: 'Nội Thất' },
  { id: 'workstations', icon: '🖥️', en: 'Workstations', vi: 'Trạm AI' },
  { id: 'equipment', icon: '⚙️', en: 'Equipment', vi: 'Thiết Bị' },
  { id: 'plants_decor', icon: '🪴', en: 'Plants & Decor', vi: 'Cây & Decor' },
  { id: 'lighting', icon: '💡', en: 'Lighting', vi: 'Đèn Chiếu' },
  { id: 'utilities', icon: '☕', en: 'Utilities', vi: 'Tiện Ích' },
  { id: 'demolish', icon: '🔨', en: 'Demolish', vi: 'Phá Dỡ' },
  { id: 'inspect_move', icon: '✋', en: 'Inspect / Move', vi: 'Chọn & Dời' },
];

function formatItemStatBadge(item: OfficeItemSpec, isVi: boolean): string {
  if (item.kind === 'decoration') {
    return isVi ? 'Trang trí (0 chỉ số)' : 'Cosmetic (0 stats)';
  }
  const parts: string[] = [];
  if (item.effects.workstationSlots) parts.push(`${item.effects.workstationSlots} Seat`);
  if (item.effects.speedBonusPct) parts.push(`+${item.effects.speedBonusPct}% Spd`);
  if (item.effects.qualityBonus) parts.push(`+${item.effects.qualityBonus} Qual`);
  if (item.effects.reworkReductionPct) parts.push(`-${item.effects.reworkReductionPct}% Rwk`);
  if (item.effects.quotaEfficiencyPct) parts.push(`+${item.effects.quotaEfficiencyPct}% Tok`);
  if (item.effects.opsEfficiencyPct) parts.push(`+${item.effects.opsEfficiencyPct}% Ops`);
  if (item.effects.revenueBonusPct) parts.push(`+${item.effects.revenueBonusPct}% Rev`);
  if (item.isDeskSurface) parts.push(isVi ? 'Mặt bàn' : 'Desk Surface');
  if (item.isChair) parts.push(isVi ? 'Ghế ngồi' : 'Chair');
  if (item.isComputer) parts.push(isVi ? 'Máy tính' : 'PC/Screen');
  return parts.slice(0, 2).join(' • ') || item.kind;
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
  onRotate,
  onUndo,
  onRedo,
  onExpandPlot,
  onCloseBuildMode,
  debugOverlay = false,
  onToggleDebugOverlay,
}) => {
  const isVi = language === 'vi';
  const [popover, setPopover] = useState<'templates' | 'expand' | null>(null);

  const activeCategory: ActiveBuildTool = toolState.activeTool;

  const displayCategory: BuildToolCategory | null = useMemo(() => {
    if (activeCategory === 'place_item') {
      return toolState.selectedItemId
        ? OFFICE_ITEMS_BY_ID[toolState.selectedItemId]?.category ?? 'furniture'
        : 'furniture';
    }
    if (activeCategory === 'apply_template') return 'room';
    return activeCategory;
  }, [activeCategory, toolState.selectedItemId]);

  const filteredItems = useMemo(() => {
    if (
      displayCategory === 'furniture' ||
      displayCategory === 'workstations' ||
      displayCategory === 'equipment' ||
      displayCategory === 'plants_decor' ||
      displayCategory === 'lighting' ||
      displayCategory === 'utilities'
    ) {
      return OFFICE_ITEM_CATALOG.filter((i) => i.category === displayCategory);
    }
    return [];
  }, [displayCategory]);

  const b = office.unlockedBounds;
  const expandCosts = useMemo(() => {
    const stepN = Math.min(2, b.minY);
    const stepS = Math.min(2, VIRTUAL_OFFICE_GRID_HEIGHT - b.maxY);
    const stepW = Math.min(2, b.minX);
    const stepE = Math.min(2, VIRTUAL_OFFICE_GRID_WIDTH - b.maxX);
    return {
      north: stepN > 0 ? (b.maxX - b.minX) * stepN * LAND_EXPANSION_COST_PER_TILE : null,
      south: stepS > 0 ? (b.maxX - b.minX) * stepS * LAND_EXPANSION_COST_PER_TILE : null,
      west: stepW > 0 ? (b.maxY - b.minY) * stepW * LAND_EXPANSION_COST_PER_TILE : null,
      east: stepE > 0 ? (b.maxY - b.minY) * stepE * LAND_EXPANSION_COST_PER_TILE : null,
    };
  }, [b]);

  return (
    <div data-testid="office-build-toolbar" className="office-build-toolbar">
      {popover === 'templates' && (
        <div
          className="office-build-popover"
          style={{ left: 16, width: 520, maxWidth: '90vw' }}
        >
          <div className="office-build-popover-head">
            <span>
              {isVi ? 'Mẫu Phòng Nhanh (Tùy Chọn)' : 'Quick Room Templates (Optional)'}
            </span>
            <button
              type="button"
              onClick={() => setPopover(null)}
              className="office-action-btn"
            >
              ✕
            </button>
          </div>
          <div className="office-build-popover-grid">
            {OFFICE_TEMPLATES.map((tpl) => {
              const selected =
                activeCategory === 'apply_template' &&
                toolState.selectedTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onSelectTemplate(tpl.id);
                    setPopover(null);
                  }}
                  className={`office-build-item-card ${selected ? 'selected' : ''}`}
                  style={{ width: '100%' }}
                >
                  <div className="office-build-item-head">
                    <span>{isVi ? tpl.nameVi : tpl.nameEn}</span>
                  </div>
                  <div className="office-build-item-meta">
                    <span>{isVi ? tpl.descriptionVi : tpl.descriptionEn}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {popover === 'expand' && (
        <div className="office-build-popover" style={{ right: 16, width: 320 }}>
          <div className="office-build-popover-head">
            <span>
              {isVi
                ? `Mở Rộng Lô Đất (${b.maxX - b.minX}×${b.maxY - b.minY} / ${VIRTUAL_OFFICE_GRID_WIDTH}×${VIRTUAL_OFFICE_GRID_HEIGHT})`
                : `Expand Plot (${b.maxX - b.minX}×${b.maxY - b.minY} / ${VIRTUAL_OFFICE_GRID_WIDTH}×${VIRTUAL_OFFICE_GRID_HEIGHT})`}
            </span>
            <button
              type="button"
              onClick={() => setPopover(null)}
              className="office-action-btn"
            >
              ✕
            </button>
          </div>
          <div className="office-build-popover-grid">
            {(
              [
                ['north', isVi ? 'Mở Phía Bắc (+2)' : 'Expand North (+2)'],
                ['south', isVi ? 'Mở Phía Nam (+2)' : 'Expand South (+2)'],
                ['west', isVi ? 'Mở Phía Tây (+2)' : 'Expand West (+2)'],
                ['east', isVi ? 'Mở Phía Đông (+2)' : 'Expand East (+2)'],
              ] as const
            ).map(([dir, label]) => {
              const cost = expandCosts[dir];
              return (
                <button
                  key={dir}
                  type="button"
                  disabled={cost === null || money < cost}
                  onClick={() => onExpandPlot(dir)}
                  className="office-action-btn"
                  style={{
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    padding: '6px 8px',
                  }}
                >
                  <span>{label}</span>
                  <strong style={{ color: '#0f766e' }}>
                    {cost === null ? (isVi ? 'Tối đa' : 'Max Edge') : `$${cost}`}
                  </strong>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Top Action & Diagnostics Row */}
      <div className="office-build-top">
        <div className="office-build-badges">
          <span className="office-pill office-pill-teal">
            🏗️ {isVi ? 'CHẾ ĐỘ XÂY DỰNG 2.5D' : '2.5D BUILD MODE'}
          </span>
          <span
            className={`office-pill ${
              workforce.capacityWarning ? 'office-pill-warn' : ''
            }`}
          >
            🤖 {workforce.assignedCount}/{workforce.totalWorkstations}{' '}
            {isVi ? 'Trạm hoạt động' : 'Stations'}
            {workforce.unassignedCount > 0 &&
              ` (${workforce.unassignedCount} ${isVi ? 'chờ bàn' : 'unassigned'})`}
          </span>
          {statusMessage && (
            <span className="office-pill office-pill-msg">{statusMessage}</span>
          )}
        </div>

        <div className="office-build-actions">
          <button
            type="button"
            onClick={onRotate}
            className="office-action-btn"
            title="Shortcut: R"
          >
            ↻ R ({toolState.previewRotationDeg}°)
          </button>
          <button
            type="button"
            onClick={() => setPopover(popover === 'templates' ? null : 'templates')}
            className="office-action-btn"
          >
            📐 {isVi ? 'Mẫu Phòng' : 'Templates'}
          </button>
          <button
            type="button"
            onClick={() => setPopover(popover === 'expand' ? null : 'expand')}
            className="office-action-btn"
          >
            🗺️ {isVi ? 'Mở Rộng Đất' : 'Expand Land'}
          </button>
          <button
            type="button"
            disabled={office.undoStack.length === 0}
            onClick={onUndo}
            data-testid="office-undo-btn"
            className="office-action-btn"
            title="Ctrl+Z"
          >
            ↶ {isVi ? 'Hoàn tác' : 'Undo'} ({office.undoStack.length})
          </button>
          <button
            type="button"
            disabled={office.redoStack.length === 0}
            onClick={onRedo}
            data-testid="office-redo-btn"
            className="office-action-btn"
            title="Ctrl+Y"
          >
            ↷ {isVi ? 'Làm lại' : 'Redo'} ({office.redoStack.length})
          </button>
          {onToggleDebugOverlay && (
            <button
              type="button"
              data-testid="room-debug-overlay-btn"
              onClick={onToggleDebugOverlay}
              className={`office-action-btn ${debugOverlay ? 'office-action-btn-dark' : ''}`}
              title={isVi ? 'Hiện/Ẩn lớp kiểm tra không gian' : 'Toggle Spatial QA Overlay'}
            >
              🧭 QA
            </button>
          )}
          <button
            type="button"
            onClick={onCloseBuildMode}
            className="office-action-btn office-action-btn-dark"
          >
            {isVi ? 'Đóng' : 'Done'}
          </button>
        </div>
      </div>

      {/* 13 Construction Categories Row */}
      <div className="office-build-cats">
        {CATEGORIES.map((cat) => {
          const active = displayCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              data-testid={`build-cat-${cat.id}`}
              onClick={() => onSelectCategory(cat.id)}
              className={`office-cat-btn ${active ? 'active' : ''}`}
            >
              <span>{cat.icon}</span>
              <span>{isVi ? cat.vi : cat.en}</span>
            </button>
          );
        })}
      </div>

      {/* Contextual Secondary Strip: Item Catalog / Floor Materials / Tool Hints */}
      {filteredItems.length > 0 && (
        <div className="office-build-strip">
          {filteredItems.map((item) => {
            const selected =
              activeCategory === 'place_item' &&
              toolState.selectedItemId === item.id;
            const affordable = money >= item.cost;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`build-item-${item.id}`}
                onClick={() => onSelectItem(item.id)}
                className={`office-build-item-card ${selected ? 'selected' : ''} ${
                  !affordable ? 'unaffordable' : ''
                }`}
              >
                <div className="office-build-item-head">
                  <span className="office-build-item-title">
                    {isVi ? item.nameVi : item.nameEn}
                  </span>
                  <span className="office-build-item-cost">${item.cost}</span>
                </div>
                <div className="office-build-item-meta">
                  <span className="office-build-item-title">
                    {formatItemStatBadge(item, isVi)}
                  </span>
                  <span className="mono" style={{ fontSize: 9.5, opacity: 0.7 }}>
                    {item.width}×{item.height}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {displayCategory === 'flooring' && (
        <div className="office-build-strip">
          {FLOOR_MATERIAL_CATALOG.map((mat) => {
            const active = toolState.selectedFloorStyle === mat.id;
            return (
              <button
                key={mat.id}
                type="button"
                onClick={() => onSelectFloorStyle(mat.id)}
                className={`office-cat-btn ${active ? 'active' : ''}`}
              >
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 3,
                    border: '1px solid #64748b',
                    backgroundColor: mat.primaryHex,
                    display: 'inline-block',
                  }}
                />
                <span>{isVi ? mat.nameVi : mat.nameEn}</span>
              </button>
            );
          })}
        </div>
      )}

      {(displayCategory === 'room' ||
        displayCategory === 'walls' ||
        displayCategory === 'doors' ||
        displayCategory === 'windows' ||
        displayCategory === 'demolish' ||
        displayCategory === 'inspect_move') && (
        <div className="office-build-hint">
          {displayCategory === 'room' &&
            (isVi
              ? `Kéo chuột trên bản đồ để tạo phòng mới (tối thiểu 3×3 • $${ROOM_TILE_BUILD_COST}/ô).`
              : `Click & drag on open lot to construct a room (min 3×3 • $${ROOM_TILE_BUILD_COST}/tile).`)}
          {displayCategory === 'walls' &&
            (isVi
              ? `Nhấn vào cạnh ô để dựng hoặc gỡ tường ($${WALL_SEGMENT_COST}/đoạn).`
              : `Click any grid edge to place or open an interior/exterior wall ($${WALL_SEGMENT_COST}).`)}
          {displayCategory === 'doors' &&
            (isVi
              ? `Nhấn vào cạnh tường để lắp cửa ra vào ($${DOOR_SEGMENT_COST}) — giúp Agent đi xuyên phòng.`
              : `Click any wall edge to cut a doorway ($${DOOR_SEGMENT_COST}) for Agent A* navigation.`)}
          {displayCategory === 'windows' &&
            (isVi
              ? `Nhấn vào cạnh tường để lắp cửa sổ kính ($${WINDOW_SEGMENT_COST}).`
              : `Click any wall edge to place an architectural window ($${WINDOW_SEGMENT_COST}).`)}
          {displayCategory === 'demolish' &&
            (isVi
              ? 'Nhấn vào đồ nội thất, tường hoặc phòng trống để bán/phá dỡ (hoàn lại 70% chi phí).'
              : 'Click furniture, a wall segment, or a room to remove/demolish (70% refund).')}
          {displayCategory === 'inspect_move' &&
            (isVi
              ? 'Nhấn vào phòng để mở bảng quản lý, nhấn vào Robot để xem việc, hoặc nhấn đồ vật để dời/xoay (R).'
              : 'Click a room to inspect, click a Robot for assignments, or select an object to move/rotate (R).')}
        </div>
      )}
    </div>
  );
};
