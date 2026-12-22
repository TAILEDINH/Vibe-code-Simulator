import React from 'react';
import { Move, RotateCw, Trash2, X } from 'lucide-react';
import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import { formatCurrency } from '../../i18n/format';
import type { VirtualOfficeWorkforce } from '../../core/office/agentWorkplaceMapper';
import {
  DEPARTMENT_REQUIREMENTS_BY_ID,
  OFFICE_ITEMS_BY_ID,
} from '../../core/office/officeCatalog';
import type {
  FloorMaterialStyle,
  FreeformRoom,
  OfficeItemSpec,
  VirtualDepartmentId,
  VirtualOfficeState,
  WallMaterialStyle,
} from '../../core/office/officeTypes';
import type { OfficeBuilderToolState } from '../../office25d/spriteTypes';
import {
  OfficeRoomInspector,
  type ProductPodOption,
} from '../OfficeRoomInspector';
import { BuildItemThumbnail } from './BuildItemThumbnail';
import { formatItemCompactStat } from './buildStudioConfig';

export interface BuildStudioInspectorProps {
  office: VirtualOfficeState;
  workforce: VirtualOfficeWorkforce;
  money: number;
  language: Locale;
  toolState: OfficeBuilderToolState;
  selectedRoom: FreeformRoom | null;
  roomInspectorOpen: boolean;
  productOptions: ProductPodOption[];
  onStartPlaceItem: (itemId: string) => void;
  onStopPlacing: () => void;
  onRotatePreview: () => void;
  onRotatePlacedObject: (
    instanceId: string,
    nextRot: 0 | 90 | 180 | 270
  ) => void;
  onStartMovePlacedObject: (instanceId: string) => void;
  onSellPlacedObject: (instanceId: string) => void;
  onClearSelectedObject: () => void;
  onCloseRoomInspector: () => void;
  onAssignDepartment: (
    roomId: string,
    departmentId: VirtualDepartmentId
  ) => void;
  onRenameRoom: (roomId: string, name: string) => void;
  onPaintFloor: (roomId: string, floorStyle: FloorMaterialStyle) => void;
  onChangeWallStyle: (roomId: string, wallStyle: WallMaterialStyle) => void;
  onResizeRoom: (
    roomId: string,
    nextRect: { x: number; y: number; width: number; height: number }
  ) => void;
  onSplitRoom: (
    roomId: string,
    axis: 'vertical' | 'horizontal',
    offset: number
  ) => void;
  onMergeRooms: (roomAId: string, roomBId: string) => void;
  onDemolishRoom: (roomId: string) => void;
  onAssignProductPod: (opt: ProductPodOption, roomId: string) => void;
  onRemoveProductPod: (areaId: string) => void;
  onSelectAgent: (agentKey: string) => void;
}

function buildEffectLines(item: OfficeItemSpec, isVi: boolean): string[] {
  const lines: string[] = [];
  const fx = item.effects;
  if (fx.workstationSlots) {
    lines.push(
      isVi
        ? `+${fx.workstationSlots} trạm làm việc cho AI Agent`
        : `+${fx.workstationSlots} AI Agent workstation slot(s)`
    );
  }
  if (fx.speedBonusPct) {
    lines.push(
      isVi
        ? `+${fx.speedBonusPct}% tốc độ thực thi tác vụ`
        : `+${fx.speedBonusPct}% task execution speed`
    );
  }
  if (fx.qualityBonus) {
    lines.push(
      isVi
        ? `+${fx.qualityBonus} điểm chất lượng sản phẩm`
        : `+${fx.qualityBonus} product quality score`
    );
  }
  if (fx.reworkReductionPct) {
    lines.push(
      isVi
        ? `-${fx.reworkReductionPct}% tỉ lệ lỗi và làm lại`
        : `-${fx.reworkReductionPct}% rework and defect rate`
    );
  }
  if (fx.quotaEfficiencyPct) {
    lines.push(
      isVi
        ? `+${fx.quotaEfficiencyPct}% hiệu suất sử dụng Quota AI`
        : `+${fx.quotaEfficiencyPct}% AI quota efficiency`
    );
  }
  if (fx.opsEfficiencyPct) {
    lines.push(
      isVi
        ? `+${fx.opsEfficiencyPct}% hiệu suất vận hành Studio`
        : `+${fx.opsEfficiencyPct}% Studio ops efficiency`
    );
  }
  if (fx.revenueBonusPct) {
    lines.push(
      isVi
        ? `+${fx.revenueBonusPct}% thưởng doanh thu sản phẩm`
        : `+${fx.revenueBonusPct}% product revenue bonus`
    );
  }
  if (fx.maxConcurrentBonus) {
    lines.push(
      isVi
        ? `+${fx.maxConcurrentBonus} dự án chạy song song`
        : `+${fx.maxConcurrentBonus} concurrent project slot`
    );
  }
  if (lines.length === 0) {
    lines.push(formatItemCompactStat(item, isVi));
  }
  return lines;
}

export const BuildStudioInspector: React.FC<BuildStudioInspectorProps> = ({
  office,
  workforce,
  money,
  language,
  toolState,
  selectedRoom,
  roomInspectorOpen,
  productOptions,
  onStartPlaceItem,
  onStopPlacing,
  onRotatePreview,
  onRotatePlacedObject,
  onStartMovePlacedObject,
  onSellPlacedObject,
  onClearSelectedObject,
  onCloseRoomInspector,
  onAssignDepartment,
  onRenameRoom,
  onPaintFloor,
  onChangeWallStyle,
  onResizeRoom,
  onSplitRoom,
  onMergeRooms,
  onDemolishRoom,
  onAssignProductPod,
  onRemoveProductPod,
  onSelectAgent,
}) => {
  const isVi = isVietnameseLocale(language);

  // 1. Active placement preview inspector
  if (toolState.activeTool === 'place_item' && toolState.selectedItemId) {
    const spec = OFFICE_ITEMS_BY_ID[toolState.selectedItemId];
    if (spec) {
      const affordable = money >= spec.cost;
      const effects = buildEffectLines(spec, isVi);
      const preferredDepts = (spec.preferredDepartments ?? [])
        .map((id) => {
          const d = DEPARTMENT_REQUIREMENTS_BY_ID[id];
          return d ? (isVi ? d.nameVi : d.nameEn) : id;
        })
        .slice(0, 3);

      return (
        <aside
          className="build-right-inspector"
          data-testid="build-item-inspector"
          aria-label={isVi ? 'Chi tiết vật phẩm đang đặt' : 'Placement Inspector'}
        >
          <div className="build-inspector-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <BuildItemThumbnail
                item={spec}
                size="inspector"
                rotationDeg={toolState.previewRotationDeg}
                locale={language}
              />
              <div style={{ minWidth: 0 }}>
                <div className="build-inspector-kicker">
                  {isVi ? 'Đang đặt vật phẩm' : 'Placing Item'}
                </div>
                <h3 className="build-inspector-title">
                  {isVi ? spec.nameVi : spec.nameEn}
                </h3>
              </div>
            </div>
            <button
              type="button"
              className="btn-icon"
              onClick={onStopPlacing}
              aria-label={isVi ? 'Hủy đặt' : 'Cancel placement'}
              style={{ width: 28, height: 28 }}
            >
              <X size={14} />
            </button>
          </div>

          <div className="build-inspector-metrics">
            <div className="build-metric-cell">
              <span>{isVi ? 'Giá' : 'Cost'}</span>
              <strong
                className="mono"
                style={{
                  color: affordable
                    ? 'var(--status-success-text)'
                    : 'var(--status-danger-text)',
                }}
              >
                {formatCurrency(spec.cost, language)}
              </strong>
            </div>
            <div className="build-metric-cell">
              <span>{isVi ? 'Kích thước' : 'Size'}</span>
              <strong className="mono">
                {spec.width}×{spec.height}
              </strong>
            </div>
            <div className="build-metric-cell">
              <span>{isVi ? 'Góc xoay' : 'Angle'}</span>
              <strong className="mono">{toolState.previewRotationDeg}°</strong>
            </div>
          </div>

          <div className="build-inspector-section">
            <div className="build-section-label">
              {isVi ? 'Công dụng & Hiệu ứng' : 'Effects & Specs'}
            </div>
            <ul className="build-effects-list">
              {effects.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          {preferredDepts.length > 0 && (
            <div className="build-dept-affinity">
              {isVi ? 'Phù hợp:' : 'Best for:'} {preferredDepts.join(', ')}
            </div>
          )}

          {!affordable && (
            <div className="build-requirement-warn">
              {isVi
                ? 'Không đủ ngân sách để đặt vật phẩm này.'
                : 'Insufficient funds to place this item.'}
            </div>
          )}

          <div className="build-inspector-actions" style={{ display: 'flex', gap: 8 }}>
            {spec.rotatable && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onRotatePreview}
                style={{ flex: 1 }}
              >
                <RotateCw size={13} />
                <span>{isVi ? 'Xoay 90°' : 'Rotate 90°'}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onStopPlacing}
            >
              {isVi ? 'Xong' : 'Done'}
            </button>
          </div>
        </aside>
      );
    }
  }

  // 2. Selected placed object inspector
  if (toolState.selectedObjectId) {
    const placed = office.placedObjects.find(
      (obj) => obj.instanceId === toolState.selectedObjectId
    );
    const spec = placed ? OFFICE_ITEMS_BY_ID[placed.itemId] : undefined;
    if (placed && spec) {
      const refund = Math.round(spec.cost * 0.7);
      const nextRot = ((placed.rotationDeg + 90) % 360) as 0 | 90 | 180 | 270;
      const effects = buildEffectLines(spec, isVi);

      return (
        <aside
          className="build-right-inspector"
          data-testid="build-object-inspector"
          aria-label={isVi ? 'Chi tiết vật thể đã đặt' : 'Placed Object Inspector'}
        >
          <div className="build-inspector-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <BuildItemThumbnail
                item={spec}
                size="inspector"
                rotationDeg={placed.rotationDeg}
                locale={language}
              />
              <div style={{ minWidth: 0 }}>
                <div className="build-inspector-kicker">
                  {isVi ? 'Vật thể đã chọn' : 'Selected Object'}
                </div>
                <h3 className="build-inspector-title">
                  {isVi ? spec.nameVi : spec.nameEn}
                </h3>
              </div>
            </div>
            <button
              type="button"
              className="btn-icon"
              onClick={onClearSelectedObject}
              aria-label={isVi ? 'Đóng' : 'Close'}
              style={{ width: 28, height: 28 }}
            >
              <X size={14} />
            </button>
          </div>

          <div className="build-inspector-metrics">
            <div className="build-metric-cell">
              <span>{isVi ? 'Vị trí' : 'Tile'}</span>
              <strong className="mono">
                ({placed.gridX}, {placed.gridY})
              </strong>
            </div>
            <div className="build-metric-cell">
              <span>{isVi ? 'Góc' : 'Angle'}</span>
              <strong className="mono">{placed.rotationDeg}°</strong>
            </div>
            <div className="build-metric-cell">
              <span>{isVi ? 'Hoàn tiền' : 'Refund'}</span>
              <strong className="mono">{formatCurrency(refund, language)}</strong>
            </div>
          </div>

          <div className="build-inspector-section">
            <div className="build-section-label">
              {isVi ? 'Công dụng' : 'Effects'}
            </div>
            <ul className="build-effects-list">
              {effects.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          <div
            className="build-inspector-actions"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}
          >
            {spec.rotatable && (
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => onRotatePlacedObject(placed.instanceId, nextRot)}
              >
                <RotateCw size={12} />
                <span>{isVi ? 'Xoay' : 'Rotate'}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => onStartMovePlacedObject(placed.instanceId)}
            >
              <Move size={12} />
              <span>{isVi ? 'Di chuyển' : 'Move'}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => onStartPlaceItem(spec.id)}
            >
              <span>{isVi ? 'Đặt thêm' : 'Place More'}</span>
            </button>
            <button
              type="button"
              className="btn btn-danger btn-xs"
              onClick={() => onSellPlacedObject(placed.instanceId)}
            >
              <Trash2 size={12} />
              <span>{isVi ? 'Bán' : 'Sell'}</span>
            </button>
          </div>
        </aside>
      );
    }
  }

  // 3. Selected room inspector
  if (roomInspectorOpen && selectedRoom) {
    return (
      <OfficeRoomInspector
        office={office}
        room={selectedRoom}
        workforce={workforce}
        productOptions={productOptions}
        language={language}
        onClose={onCloseRoomInspector}
        onAssignDepartment={onAssignDepartment}
        onRenameRoom={onRenameRoom}
        onPaintFloor={onPaintFloor}
        onChangeWallStyle={onChangeWallStyle}
        onResizeRoom={onResizeRoom}
        onSplitRoom={onSplitRoom}
        onMergeRooms={onMergeRooms}
        onDemolishRoom={onDemolishRoom}
        onAssignProductPod={onAssignProductPod}
        onRemoveProductPod={onRemoveProductPod}
        onSelectAgent={onSelectAgent}
      />
    );
  }

  return null;
};
