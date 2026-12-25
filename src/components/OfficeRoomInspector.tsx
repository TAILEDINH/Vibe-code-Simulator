import { isVietnameseLocale } from '../i18n/locales';
import type { Locale } from '../i18n/types';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Layers,
  Maximize2,
  Trash2,
  X,
} from 'lucide-react';
import { formatCurrency } from '../i18n/format';
import { VirtualOfficeWorkforce } from '../core/office/agentWorkplaceMapper';
import {
  DEPARTMENT_REQUIREMENTS,
  DEPARTMENT_REQUIREMENTS_BY_ID,
  FLOOR_MATERIAL_CATALOG,
  WALL_MATERIAL_CATALOG,
} from '../core/office/officeCatalog';
import { evaluateRoomReadiness } from '../core/office/officePathfinding';
import {
  FloorMaterialStyle,
  FreeformRoom,
  VirtualDepartmentId,
  VirtualOfficeState,
  WallMaterialStyle,
} from '../core/office/officeTypes';

export interface ProductPodOption {
  sourceType: 'product' | 'project';
  targetId: string;
  title: string;
  departmentId: VirtualDepartmentId;
}

export interface OfficeRoomInspectorProps {
  office: VirtualOfficeState;
  room: FreeformRoom;
  workforce: VirtualOfficeWorkforce;
  productOptions: ProductPodOption[];
  language: Locale;
  onClose: () => void;
  onAssignDepartment: (roomId: string, departmentId: VirtualDepartmentId) => void;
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

function canMergeRooms(a: FreeformRoom, b: FreeformRoom): boolean {
  if (a.id === b.id) return false;
  const sameRowSpan =
    a.y === b.y &&
    a.height === b.height &&
    (a.x + a.width === b.x || b.x + b.width === a.x);
  const sameColSpan =
    a.x === b.x &&
    a.width === b.width &&
    (a.y + a.height === b.y || b.y + b.height === a.y);
  return sameRowSpan || sameColSpan;
}

export const OfficeRoomInspector: React.FC<OfficeRoomInspectorProps> = ({
  office,
  room,
  workforce,
  productOptions,
  language,
  onClose,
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
  const [nameInput, setNameInput] = useState(room.customName ?? '');
  const [selectedPodKey, setSelectedPodKey] = useState('');
  const [activeTab, setActiveTab] = useState<'assign' | 'style' | 'manage'>('assign');
  const [confirmDemolish, setConfirmDemolish] = useState(false);

  useEffect(() => {
    setNameInput(room.customName ?? '');
    setConfirmDemolish(false);
  }, [room.id, room.customName]);

  const deptSpec = DEPARTMENT_REQUIREMENTS_BY_ID[room.departmentId];
  const readiness = useMemo(
    () => evaluateRoomReadiness(office, room),
    [office, room]
  );

  const agentsInRoom = useMemo(
    () => workforce.employees.filter((e) => e.roomId === room.id),
    [workforce.employees, room.id]
  );

  const mergeCandidates = useMemo(
    () => office.rooms.filter((other) => canMergeRooms(room, other)),
    [office.rooms, room]
  );

  const boundPods = useMemo(
    () => office.productWorkAreas.filter((p) => p.roomId === room.id),
    [office.productWorkAreas, room.id]
  );

  const isReady =
    readiness.hasAccessibleEntrance &&
    readiness.usableWorkstations >= readiness.requiredWorkstations;

  return (
    <aside
      data-testid="office-room-inspector"
      className="build-right-inspector office-room-inspector-dark"
      aria-label={isVi ? 'Quản lý & Phân công Phòng' : 'Room Assignment & Inspector'}
    >
      {/* Header */}
      <div className="build-inspector-head">
        <div style={{ minWidth: 0 }}>
          <div className="build-inspector-kicker">
            {isVi ? 'Phòng đã chọn' : 'Selected Room'} · {room.width}×{room.height}
          </div>
          <h3 className="build-inspector-title">
            {room.customName ||
              (isVi ? deptSpec?.nameVi : deptSpec?.nameEn) ||
              room.departmentId}
          </h3>
          <div
            className="mono"
            style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}
          >
            ({room.x}, {room.y}) · {room.width * room.height} {isVi ? 'ô' : 'tiles'}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn-icon"
          aria-label={isVi ? 'Đóng' : 'Close'}
          style={{ width: 28, height: 28 }}
        >
          <X size={14} />
        </button>
      </div>

      {/* Live Compact Readiness Strip */}
      <div
        className="build-readiness-strip"
        style={{
          borderColor: isReady
            ? 'var(--status-success-border)'
            : 'var(--status-warning-border)',
          background: isReady
            ? 'var(--status-success-bg)'
            : 'var(--status-warning-bg)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {isReady ? (
            <CheckCircle2 size={14} color="var(--status-success)" />
          ) : (
            <AlertTriangle size={14} color="var(--status-warning)" />
          )}
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: isReady ? 'var(--status-success-text)' : 'var(--status-warning-text)',
            }}
          >
            {isReady
              ? isVi
                ? 'Sẵn sàng hoạt động'
                : 'Operational'
              : isVi
              ? 'Cần hoàn thiện'
              : 'Needs Setup'}
          </span>
        </div>
        <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
          {readiness.usableWorkstations}/{readiness.requiredWorkstations}{' '}
          {isVi ? 'trạm' : 'seats'} ·{' '}
          {readiness.hasAccessibleEntrance
            ? isVi
              ? 'Có cửa'
              : 'Access OK'
            : isVi
            ? 'Thiếu cửa'
            : 'No Door'}
        </span>
      </div>

      {/* Compact 3-Tab Switcher so the inspector stays tidy & never overwhelms */}
      <div className="build-seg-tabs" role="tablist">
        {(
          [
            ['assign', isVi ? 'Chức năng' : 'Assign'],
            ['style', isVi ? 'Vật liệu' : 'Style'],
            ['manage', isVi ? 'Kích thước' : 'Layout'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            className={`build-seg-tab ${activeTab === id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: ROOM FUNCTIONAL ASSIGNMENT & NAME */}
      {activeTab === 'assign' && (
        <div className="build-inspector-scroll-section">
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={isVi ? deptSpec?.nameVi : deptSpec?.nameEn}
              className="build-dark-input"
            />
            <button
              type="button"
              onClick={() => onRenameRoom(room.id, nameInput)}
              className="btn btn-primary btn-xs"
            >
              {isVi ? 'Lưu' : 'Save'}
            </button>
          </div>

          <div className="build-section-label" style={{ marginTop: 4 }}>
            <Layers size={12} color="var(--status-info)" />
            <span>{isVi ? 'Chọn Chức năng Phòng' : 'Assign Room Function'}</span>
          </div>

          {/* Native select preserved for deterministic tests & accessibility */}
          <select
            data-testid="room-dept-select"
            value={room.departmentId}
            onChange={(e) =>
              onAssignDepartment(room.id, e.target.value as VirtualDepartmentId)
            }
            className="build-dark-select"
          >
            {DEPARTMENT_REQUIREMENTS.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {isVi ? dept.nameVi : dept.nameEn}
              </option>
            ))}
          </select>

          {/* Visual 2-Column Quick Department Assignment Grid */}
          <div className="build-dept-grid">
            {DEPARTMENT_REQUIREMENTS.map((dept) => {
              const active = room.departmentId === dept.id;
              return (
                <button
                  key={dept.id}
                  type="button"
                  data-testid={`assign-dept-${dept.id}`}
                  onClick={() => onAssignDepartment(room.id, dept.id)}
                  className={`build-dept-chip ${active ? 'active' : ''}`}
                >
                  <span
                    className="build-dept-swatch"
                    style={{ backgroundColor: dept.accentColor }}
                  />
                  <span className="build-dept-chip-label">
                    {isVi ? dept.nameVi : dept.nameEn}
                  </span>
                  {active && <Check size={12} color="var(--primary)" style={{ flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>

          {(isVi ? readiness.missingItemsVi : readiness.missingItemsEn).length > 0 && (
            <div className="build-requirement-warn">
              {isVi ? 'Cần bổ sung: ' : 'Missing: '}
              {(isVi ? readiness.missingItemsVi : readiness.missingItemsEn).join(', ')}
            </div>
          )}

          {/* Assigned Agents */}
          <div className="build-section-label" style={{ marginTop: 4 }}>
            <Bot size={12} color="var(--primary)" />
            <span>
              {isVi
                ? `Agent trong phòng (${agentsInRoom.length})`
                : `Assigned Agents (${agentsInRoom.length})`}
            </span>
          </div>
          {agentsInRoom.length === 0 ? (
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {isVi ? 'Chưa có Agent làm việc trong phòng này.' : 'No active Agents assigned here yet.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {agentsInRoom.map((emp) => (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => onSelectAgent(emp.agentKey)}
                  className="btn btn-outline btn-xs"
                  style={{ justifyContent: 'space-between' }}
                >
                  <span>{emp.name}</span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{emp.status}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FLOOR & WALL MATERIALS */}
      {activeTab === 'style' && (
        <div className="build-inspector-scroll-section">
          <div className="build-section-label">
            <span>
              {isVi
                ? `Chất liệu Sàn (${formatCurrency(5, 'vi')}/ô)`
                : `Floor Material (${formatCurrency(5, 'en')}/tile)`}
            </span>
          </div>
          <div className="build-swatch-grid">
            {FLOOR_MATERIAL_CATALOG.map((f) => {
              const active = room.floorStyle === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onPaintFloor(room.id, f.id)}
                  className={`build-swatch-card ${active ? 'active' : ''}`}
                >
                  <span
                    className="build-swatch-preview"
                    style={{
                      background: `linear-gradient(135deg, ${f.primaryHex}, ${f.secondaryHex})`,
                    }}
                  />
                  <span className="build-swatch-label">
                    {isVi ? f.nameVi : f.nameEn}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="build-section-label" style={{ marginTop: 6 }}>
            <span>{isVi ? 'Vách ngăn & Tường' : 'Walls & Partitions'}</span>
          </div>
          <select
            value={room.wallStyle}
            onChange={(e) =>
              onChangeWallStyle(room.id, e.target.value as WallMaterialStyle)
            }
            className="build-dark-select"
          >
            {WALL_MATERIAL_CATALOG.map((w) => (
              <option key={w.id} value={w.id}>
                {isVi ? w.nameVi : w.nameEn}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* TAB 3: DIMENSIONS, SPLIT, MERGE, PODS & DEMOLISH */}
      {activeTab === 'manage' && (
        <div className="build-inspector-scroll-section">
          <div className="build-section-label">
            <Maximize2 size={12} color="var(--status-info)" />
            <span>{isVi ? 'Điều chỉnh Kích thước' : 'Resize Room'}</span>
          </div>
          <div className="build-dim-grid">
            <button
              type="button"
              onClick={() => onResizeRoom(room.id, { ...room, width: room.width + 1 })}
              className="btn btn-outline btn-xs"
            >
              +W
            </button>
            <button
              type="button"
              disabled={room.width <= 3}
              onClick={() => onResizeRoom(room.id, { ...room, width: room.width - 1 })}
              className="btn btn-outline btn-xs"
            >
              -W
            </button>
            <button
              type="button"
              onClick={() => onResizeRoom(room.id, { ...room, height: room.height + 1 })}
              className="btn btn-outline btn-xs"
            >
              +H
            </button>
            <button
              type="button"
              disabled={room.height <= 3}
              onClick={() => onResizeRoom(room.id, { ...room, height: room.height - 1 })}
              className="btn btn-outline btn-xs"
            >
              -H
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              type="button"
              disabled={room.width < 6}
              onClick={() =>
                onSplitRoom(room.id, 'vertical', Math.floor(room.width / 2))
              }
              className="btn btn-outline btn-xs"
            >
              {isVi ? 'Chia Dọc (≥6W)' : 'Split Vert (≥6W)'}
            </button>
            <button
              type="button"
              disabled={room.height < 6}
              onClick={() =>
                onSplitRoom(room.id, 'horizontal', Math.floor(room.height / 2))
              }
              className="btn btn-outline btn-xs"
            >
              {isVi ? 'Chia Ngang (≥6H)' : 'Split Horiz (≥6H)'}
            </button>
          </div>

          {mergeCandidates.map((cand) => (
            <button
              key={cand.id}
              type="button"
              onClick={() => onMergeRooms(room.id, cand.id)}
              className="btn btn-primary btn-xs"
            >
              {isVi ? 'Gộp với ' : 'Merge with '}
              {cand.customName || cand.departmentId}
            </button>
          ))}

          {/* Product / Project Pods */}
          <div className="build-section-label" style={{ marginTop: 6 }}>
            <span>{isVi ? 'Khu Dự án / Sản phẩm' : 'Product / Project Pods'}</span>
          </div>
          {boundPods.map((pod) => (
            <div key={pod.id} className="build-pod-row">
              <span>{pod.title}</span>
              <button
                type="button"
                onClick={() => onRemoveProductPod(pod.id)}
                className="btn-icon"
                style={{ width: 22, height: 22 }}
                aria-label="Remove pod"
              >
                <X size={12} color="var(--status-danger-text)" />
              </button>
            </div>
          ))}
          {productOptions.length > 0 && (
            <div style={{ display: 'flex', gap: 5 }}>
              <select
                value={selectedPodKey}
                onChange={(e) => setSelectedPodKey(e.target.value)}
                className="build-dark-select"
              >
                <option value="">
                  {isVi ? 'Chọn dự án/sản phẩm...' : 'Select project/product...'}
                </option>
                {productOptions.map((opt) => (
                  <option
                    key={`${opt.sourceType}:${opt.targetId}`}
                    value={`${opt.sourceType}:${opt.targetId}`}
                  >
                    {opt.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!selectedPodKey}
                onClick={() => {
                  const match = productOptions.find(
                    (o) => `${o.sourceType}:${o.targetId}` === selectedPodKey
                  );
                  if (match) {
                    onAssignProductPod(match, room.id);
                    setSelectedPodKey('');
                  }
                }}
                className="btn btn-primary btn-xs"
              >
                +Pod
              </button>
            </div>
          )}

          {/* Demolish Room with safe confirm */}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
            {!confirmDemolish ? (
              <button
                type="button"
                onClick={() => setConfirmDemolish(true)}
                className="btn btn-danger-outline btn-xs"
                style={{ width: '100%' }}
              >
                <Trash2 size={12} />
                <span>{isVi ? 'Phá dỡ Phòng (Hoàn 70%)' : 'Demolish Room (70% Refund)'}</span>
              </button>
            ) : (
              <div className="build-confirm-sell-box">
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--status-danger-text)' }}>
                  {isVi ? 'Xác nhận phá dỡ phòng này?' : 'Confirm room demolition?'}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-xs"
                    style={{ flex: 1 }}
                    onClick={() => onDemolishRoom(room.id)}
                  >
                    {isVi ? 'Phá dỡ' : 'Demolish'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => setConfirmDemolish(false)}
                  >
                    {isVi ? 'Hủy' : 'Cancel'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
