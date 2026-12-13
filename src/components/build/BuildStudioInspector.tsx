import React, { useEffect, useState } from 'react';
import {
  Move,
  RotateCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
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

export interface BuildStudioInspectorProps {
  office: VirtualOfficeState;
  workforce: VirtualOfficeWorkforce;
  money: number;
  language: 'en' | 'vi';
  toolState: OfficeBuilderToolState;
  selectedRoom: FreeformRoom | null;
  roomInspectorOpen: boolean;
  productOptions: ProductPodOption[];
  onStartPlaceItem: (itemId: string) => void;
  onStopPlacing: () => void;
  onRotatePreview: () => void;
  onRotatePlacedObject: (instanceId: string, nextRot: 0 | 90 | 180 | 270) => void;
  onStartMovePlacedObject: (instanceId: string) => void;
  onSellPlacedObject: (instanceId: string) => void;
  onClearSelectedObject: () => void;
  onCloseRoomInspector: () => void;
  onAssignDepartment: (roomId: string, departmentId: VirtualDepartmentId) => void;
  onRenameRoom: (roomId: string, name: string) => void;
  onPaintFloor: (roomId: string, floorStyle: FloorMaterialStyle) => void;
  onChangeWallStyle: (roomId: string, wallStyle: WallMaterialStyle) => void;
  onResizeRoom: (
    roomId: string,
    nextRect: { x: number; y: number; width: number; height: number }
  ) => void;
  onSplitRoom: (roomId: string, axis: 'vertical' | 'horizontal', offset: number) => void;
  onMergeRooms: (roomAId: string, roomBId: string) => void;
  onDemolishRoom: (roomId: string) => void;
  onAssignProductPod: (opt: ProductPodOption, roomId: string) => void;
  onRemoveProductPod: (areaId: string) => void;
  onSelectAgent: (agentKey: string) => void;
}

function listEffectLines(spec: OfficeItemSpec, isVi: boolean): string[] {
  const out: string[] = [];
  const fx = spec.effects;
  if (fx.workstationSlots) {
    out.push(
      isVi
        ? `+${fx.workstationSlots} trạm làm việc AI Agent`
        : `+${fx.workstationSlots} AI Agent workstation slot`
    );
  }
  if (fx.speedBonusPct) {
    out.push(isVi ? `+${fx.speedBonusPct}% tốc độ thực thi` : `+${fx.speedBonusPct}% execution speed`);
  }
  if (fx.qualityBonus) {
    out.push(isVi ? `+${fx.qualityBonus} điểm chất lượng QA` : `+${fx.qualityBonus} QA quality score`);
  }
  if (fx.reworkReductionPct) {
    out.push(isVi ? `-${fx.reworkReductionPct}% tỉ lệ lỗi phải sửa` : `-${fx.reworkReductionPct}% rework rate`);
  }
  if (fx.quotaEfficiencyPct) {
    out.push(isVi ? `+${fx.quotaEfficiencyPct}% hiệu suất quota AI` : `+${fx.quotaEfficiencyPct}% AI quota efficiency`);
  }
  if (fx.opsEfficiencyPct) {
    out.push(isVi ? `+${fx.opsEfficiencyPct}% hiệu suất vận hành` : `+${fx.opsEfficiencyPct}% operations efficiency`);
  }
  if (fx.revenueBonusPct) {
    out.push(isVi ? `+${fx.revenueBonusPct}% tăng trưởng doanh thu` : `+${fx.revenueBonusPct}% revenue bonus`);
  }
  if (fx.maxConcurrentBonus) {
    out.push(isVi ? `+${fx.maxConcurrentBonus} tác vụ song song` : `+${fx.maxConcurrentBonus} concurrent tasks`);
  }
  return out;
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
  const isVi = language === 'vi';
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);

  useEffect(() => {
    setConfirmSellId(null);
  }, [toolState.selectedObjectId, toolState.selectedItemId]);

  if (roomInspectorOpen && selectedRoom) {
    return (
      <div className="build-right-inspector-wrap">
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
      </div>
    );
  }

  const placedObj = toolState.selectedObjectId
    ? office.placedObjects.find((o) => o.instanceId === toolState.selectedObjectId) ?? null
    : null;
  const placedSpec = placedObj ? OFFICE_ITEMS_BY_ID[placedObj.itemId] ?? null : null;

  if (placedObj && placedSpec) {
    const refund = Math.round(placedSpec.cost * 0.7);
    const nextRot = ((placedObj.rotationDeg + 90) % 360) as 0 | 90 | 180 | 270;
    const effectLines = listEffectLines(placedSpec, isVi);

    return (
      <div className="build-right-inspector-wrap">
        <aside className="build-right-inspector" data-testid="build-object-inspector">
          <div className="build-inspector-head">
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 }}>
              <BuildItemThumbnail
                item={placedSpec}
                size="lg"
                locale={language}
                rotationDeg={placedObj.rotationDeg}
              />
              <div style={{ minWidth: 0 }}>
                <div className="build-inspector-kicker">
                  {isVi ? 'Vật thể đã đặt' : 'Placed Object'}
                </div>
                <h3 className="build-inspector-title">
                  {isVi ? placedSpec.nameVi : placedSpec.nameEn}
                </h3>
              </div>
            </div>
            <button
              type="button"
              className="btn-icon"
              onClick={onClearSelectedObject}
              aria-label={isVi ? 'Đóng' : 'Close'}
            >
              <X size={14} />
            </button>
          </div>

          <div className="build-inspector-metrics">
            <div className="build-metric-cell">
              <span>{isVi ? 'Vị trí' : 'Tile'}</span>
              <strong className="mono">
                ({placedObj.gridX}, {placedObj.gridY})
              </strong>
            </div>
            <div className="build-metric-cell">
              <span>{isVi ? 'Xoay' : 'Angle'}</span>
              <strong className="mono">{placedObj.rotationDeg}°</strong>
            </div>
            <div className="build-metric-cell">
              <span>{isVi ? 'Hoàn tiền' : 'Refund'}</span>
              <strong className="mono">{formatCurrency(refund, language)}</strong>
            </div>
          </div>

          {effectLines.length > 0 && (
            <div className="build-inspector-section">
              <div className="build-section-label">
                <Sparkles size={12} />
                <span>{isVi ? 'Hiệu ứng hoạt động' : 'Active Effects'}</span>
              </div>
              <ul className="build-effects-list">
                {effectLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="build-inspector-actions">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {placedSpec.rotatable && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onRotatePlacedObject(placedObj.instanceId, nextRot)}
                >
                  <RotateCw size={13} />
                  <span>{isVi ? 'Xoay 90°' : 'Rotate 90°'}</span>
                </button>
              )}
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onStartMovePlacedObject(placedObj.instanceId)}
              >
                <Move size={13} />
                <span>{isVi ? 'Di chuyển' : 'Move'}</span>
              </button>
            </div>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => onStartPlaceItem(placedSpec.id)}
            >
              {isVi ? 'Đặt thêm bản sao' : 'Place Another Copy'}
            </button>

            {confirmSellId === placedObj.instanceId ? (
              <div className="build-confirm-sell-box">
                <span style={{ fontSize: 11, fontWeight: 700 }}>
                  {isVi
                    ? `Bán lấy lại ${formatCurrency(refund, language)}?`
                    : `Sell for ${formatCurrency(refund, language)} refund?`}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn-danger"
                    style={{ flex: 1 }}
                    onClick={() => {
                      onSellPlacedObject(placedObj.instanceId);
                      setConfirmSellId(null);
                    }}
                  >
                    {isVi ? 'Xác nhận bán' : 'Confirm Sell'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setConfirmSellId(null)}
                  >
                    {isVi ? 'Hủy' : 'Cancel'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirmSellId(placedObj.instanceId)}
              >
                <Trash2 size={13} />
                <span>
                  {isVi
                    ? `Bán (${formatCurrency(refund, language)})`
                    : `Sell (${formatCurrency(refund, language)})`}
                </span>
              </button>
            )}
          </div>
        </aside>
      </div>
    );
  }

  const activePlaceSpec =
    toolState.activeTool === 'place_item' && toolState.selectedItemId
      ? OFFICE_ITEMS_BY_ID[toolState.selectedItemId] ?? null
      : null;

  if (activePlaceSpec) {
    const affordable = money >= activePlaceSpec.cost;
    const effectLines = listEffectLines(activePlaceSpec, isVi);
    const deptLabels = (activePlaceSpec.preferredDepartments ?? [])
      .map((d) => {
        const meta = DEPARTMENT_REQUIREMENTS_BY_ID[d];
        return meta ? (isVi ? meta.nameVi : meta.nameEn) : d;
      })
      .slice(0, 3);

    return (
      <div className="build-right-inspector-wrap">
        <aside className="build-right-inspector" data-testid="build-item-inspector">
          <div className="build-inspector-head">
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 }}>
              <BuildItemThumbnail
                item={activePlaceSpec}
                size="lg"
                locale={language}
                rotationDeg={toolState.previewRotationDeg}
              />
              <div style={{ minWidth: 0 }}>
                <div className="build-inspector-kicker">
                  {isVi ? 'Đang đặt vật phẩm' : 'Placing Item'}
                </div>
                <h3 className="build-inspector-title">
                  {isVi ? activePlaceSpec.nameVi : activePlaceSpec.nameEn}
                </h3>
              </div>
            </div>
            <button
              type="button"
              className="btn-icon"
              onClick={onStopPlacing}
              aria-label={isVi ? 'Hủy đặt' : 'Cancel placement'}
            >
              <X size={14} />
            </button>
          </div>

          <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {isVi ? activePlaceSpec.descriptionVi : activePlaceSpec.descriptionEn}
          </p>

          <div className="build-inspector-metrics">
            <div className="build-metric-cell">
              <span>{isVi ? 'Giá' : 'Cost'}</span>
              <strong
                className="mono"
                style={{
                  color: affordable ? 'var(--status-success-text)' : 'var(--status-danger-text)',
                }}
              >
                {formatCurrency(activePlaceSpec.cost, language)}
              </strong>
            </div>
            <div className="build-metric-cell">
              <span>{isVi ? 'Kích thước' : 'Size'}</span>
              <strong className="mono">
                {activePlaceSpec.width}×{activePlaceSpec.height}
              </strong>
            </div>
            <div className="build-metric-cell">
              <span>{isVi ? 'Hướng' : 'Angle'}</span>
              <strong className="mono">{toolState.previewRotationDeg}°</strong>
            </div>
          </div>

          {!affordable && (
            <div className="build-requirement-warn">
              {isVi
                ? 'Chưa đủ ngân sách để đặt vật phẩm này.'
                : 'Insufficient funds to place this item.'}
            </div>
          )}

          {effectLines.length > 0 && (
            <div className="build-inspector-section">
              <div className="build-section-label">
                <Sparkles size={12} />
                <span>{isVi ? 'Lợi ích phòng' : 'Studio Bonuses'}</span>
              </div>
              <ul className="build-effects-list">
                {effectLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          {deptLabels.length > 0 && (
            <div className="build-dept-affinity">
              <span>
                {isVi ? 'Phù hợp: ' : 'Best for: '}
                {deptLabels.join(', ')}
              </span>
            </div>
          )}

          <div className="build-inspector-actions">
            {activePlaceSpec.rotatable && (
              <button type="button" className="btn-secondary" onClick={onRotatePreview}>
                <RotateCw size={13} />
                <span>{isVi ? 'Xoay hướng đặt (R)' : 'Rotate Preview (R)'}</span>
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={onStopPlacing}>
              {isVi ? 'Dừng đặt (Esc)' : 'Stop Placing (Esc)'}
            </button>
          </div>
        </aside>
      </div>
    );
  }

  return null;
};
