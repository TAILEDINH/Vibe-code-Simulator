import React, { useEffect, useMemo, useState } from 'react';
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
  language: 'en' | 'vi';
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
  const isVi = language === 'vi';
  const [nameInput, setNameInput] = useState(room.customName ?? '');
  const [selectedPodKey, setSelectedPodKey] = useState('');

  useEffect(() => {
    setNameInput(room.customName ?? '');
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

  return (
    <div data-testid="office-room-inspector" className="office-room-inspector">
      {/* Header */}
      <div className="office-inspector-head">
        <div>
          <div className="office-inspector-label" style={{ color: '#0f766e' }}>
            {isVi ? 'Thanh Tra Phòng 2.5D' : '2.5D Room Inspector'}
          </div>
          <div style={{ fontWeight: 800, fontSize: 13.5, color: '#0f172a' }}>
            {room.customName ||
              (isVi ? deptSpec?.nameVi : deptSpec?.nameEn) ||
              room.departmentId}
          </div>
          <div style={{ fontSize: 11, color: '#64748b' }}>
            {room.width}×{room.height} ({room.width * room.height} tiles) • ({room.x},{' '}
            {room.y})
          </div>
        </div>
        <button type="button" onClick={onClose} className="office-action-btn">
          ✕
        </button>
      </div>

      {/* Custom Name & Department Assignment */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div className="office-inspector-label">
          {isVi ? 'Tên Phòng Tùy Chỉnh' : 'Custom Room Name'}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder={isVi ? deptSpec?.nameVi : deptSpec?.nameEn}
            className="office-inspector-input"
          />
          <button
            type="button"
            onClick={() => onRenameRoom(room.id, nameInput)}
            className="office-action-btn office-action-btn-dark"
          >
            {isVi ? 'Lưu' : 'Save'}
          </button>
        </div>

        <div className="office-inspector-label" style={{ marginTop: 2 }}>
          {isVi ? 'Chức Năng Bộ Phận' : 'Department Function'}
        </div>
        <select
          data-testid="room-dept-select"
          value={room.departmentId}
          onChange={(e) =>
            onAssignDepartment(room.id, e.target.value as VirtualDepartmentId)
          }
          className="office-inspector-select"
        >
          {DEPARTMENT_REQUIREMENTS.map((dept) => (
            <option key={dept.id} value={dept.id}>
              {isVi ? dept.nameVi : dept.nameEn}
            </option>
          ))}
        </select>
      </div>

      {/* Live Functional Readiness Checklist */}
      <div className="office-inspector-box">
        <div className="office-inspector-label">
          {isVi ? 'Kiểm Tra Khả Năng Hoạt Động' : 'Functional Readiness'}
        </div>
        <div className="office-inspector-row">
          <span>{isVi ? 'Trạm làm việc hợp lệ:' : 'Usable Workstations:'}</span>
          <strong
            style={{
              color:
                readiness.usableWorkstations >= readiness.requiredWorkstations
                  ? '#047857'
                  : '#b45309',
            }}
          >
            {readiness.usableWorkstations} / {readiness.requiredWorkstations}
          </strong>
        </div>
        <div className="office-inspector-row">
          <span>{isVi ? 'Lối đi từ cửa chính:' : 'Entrance Access Route:'}</span>
          <strong
            style={{
              color: readiness.hasAccessibleEntrance ? '#047857' : '#b91c1c',
            }}
          >
            {readiness.hasAccessibleEntrance
              ? isVi
                ? 'Thông suốt (A*)'
                : 'Accessible (A*)'
              : isVi
              ? 'Bị chặn / Thiếu cửa!'
              : 'Blocked / Needs Door!'}
          </strong>
        </div>
        <div style={{ fontSize: 10.5, color: '#475569' }}>
          {isVi ? deptSpec?.requiredEquipmentNoteVi : deptSpec?.requiredEquipmentNoteEn}
        </div>
        {(isVi ? readiness.missingItemsVi : readiness.missingItemsEn).length > 0 && (
          <div
            style={{
              borderRadius: 6,
              background: '#fef3c7',
              padding: '4px 6px',
              fontSize: 10.5,
              color: '#92400e',
              fontWeight: 600,
            }}
          >
            {isVi ? 'Cần bổ sung: ' : 'Missing: '}
            {(isVi ? readiness.missingItemsVi : readiness.missingItemsEn).join(', ')}
          </div>
        )}
      </div>

      {/* Floor & Wall Materials */}
      <div className="office-inspector-section">
        <div className="office-inspector-label">
          {isVi ? 'Chất Liệu Sàn ($5/ô)' : 'Floor Style ($5/tile)'}
        </div>
        <div className="office-inspector-grid-3">
          {FLOOR_MATERIAL_CATALOG.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onPaintFloor(room.id, f.id)}
              className={`office-cat-btn ${room.floorStyle === f.id ? 'active' : ''}`}
              style={{ fontSize: 10, padding: '4px 6px' }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 2,
                  backgroundColor: f.primaryHex,
                  border: '1px solid #94a3b8',
                  flexShrink: 0,
                }}
              />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {isVi ? f.nameVi : f.nameEn}
              </span>
            </button>
          ))}
        </div>

        <div className="office-inspector-label">
          {isVi ? 'Kiểu Tường / Vách Ngăn' : 'Wall Style'}
        </div>
        <select
          value={room.wallStyle}
          onChange={(e) =>
            onChangeWallStyle(room.id, e.target.value as WallMaterialStyle)
          }
          className="office-inspector-select"
        >
          {WALL_MATERIAL_CATALOG.map((w) => (
            <option key={w.id} value={w.id}>
              {isVi ? w.nameVi : w.nameEn}
            </option>
          ))}
        </select>
      </div>

      {/* Structural Resize, Split & Merge */}
      <div className="office-inspector-section">
        <div className="office-inspector-label">
          {isVi ? 'Cấu Trúc & Kích Thước' : 'Dimensions & Structure'}
        </div>
        <div className="office-inspector-grid-4">
          <button
            type="button"
            onClick={() =>
              onResizeRoom(room.id, { ...room, width: room.width + 1 })
            }
            className="office-action-btn"
          >
            +W
          </button>
          <button
            type="button"
            disabled={room.width <= 3}
            onClick={() =>
              onResizeRoom(room.id, { ...room, width: room.width - 1 })
            }
            className="office-action-btn"
          >
            -W
          </button>
          <button
            type="button"
            onClick={() =>
              onResizeRoom(room.id, { ...room, height: room.height + 1 })
            }
            className="office-action-btn"
          >
            +H
          </button>
          <button
            type="button"
            disabled={room.height <= 3}
            onClick={() =>
              onResizeRoom(room.id, { ...room, height: room.height - 1 })
            }
            className="office-action-btn"
          >
            -H
          </button>
        </div>

        <div className="office-build-popover-grid">
          <button
            type="button"
            disabled={room.width < 6}
            onClick={() =>
              onSplitRoom(room.id, 'vertical', Math.floor(room.width / 2))
            }
            className="office-action-btn"
          >
            {isVi ? 'Chia Dọc (≥6W)' : 'Split Vert (≥6W)'}
          </button>
          <button
            type="button"
            disabled={room.height < 6}
            onClick={() =>
              onSplitRoom(room.id, 'horizontal', Math.floor(room.height / 2))
            }
            className="office-action-btn"
          >
            {isVi ? 'Chia Ngang (≥6H)' : 'Split Horiz (≥6H)'}
          </button>
        </div>

        {mergeCandidates.map((cand) => (
          <button
            key={cand.id}
            type="button"
            onClick={() => onMergeRooms(room.id, cand.id)}
            className="office-action-btn"
            style={{ background: '#f0fdfa', borderColor: '#5eead4', color: '#0f766e' }}
          >
            {isVi ? 'Gộp với ' : 'Merge with '}
            {cand.customName || cand.departmentId}
          </button>
        ))}
      </div>

      {/* Product / Project Pods in this Room */}
      <div className="office-inspector-section">
        <div className="office-inspector-label">
          {isVi ? 'Khu Dự Án / Sản Phẩm' : 'Product / Project Pods'}
        </div>
        {boundPods.map((pod) => (
          <div key={pod.id} className="office-inspector-row">
            <span style={{ fontWeight: 600 }}>{pod.title}</span>
            <button
              type="button"
              onClick={() => onRemoveProductPod(pod.id)}
              className="office-action-btn"
              style={{ color: '#b91c1c' }}
            >
              ✕
            </button>
          </div>
        ))}
        {productOptions.length > 0 && (
          <div style={{ display: 'flex', gap: 4 }}>
            <select
              value={selectedPodKey}
              onChange={(e) => setSelectedPodKey(e.target.value)}
              className="office-inspector-select"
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
              className="office-action-btn office-action-btn-dark"
            >
              +Pod
            </button>
          </div>
        )}
      </div>

      {/* Agents Working in Room */}
      <div className="office-inspector-section">
        <div className="office-inspector-label">
          {isVi
            ? `Nhân sự Robot (${agentsInRoom.length})`
            : `Assigned Robots (${agentsInRoom.length})`}
        </div>
        {agentsInRoom.length === 0 ? (
          <div style={{ fontSize: 11, color: '#94a3b8' }}>
            {isVi ? 'Chưa có Agent làm việc ở đây.' : 'No active Agents currently in room.'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {agentsInRoom.map((emp) => (
              <button
                key={emp.id}
                type="button"
                onClick={() => onSelectAgent(emp.agentKey)}
                className="office-action-btn"
                style={{ justifyContent: 'space-between' }}
              >
                <span>{emp.name}</span>
                <span style={{ fontSize: 10, opacity: 0.7 }}>{emp.status}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Demolish Room */}
      <div className="office-inspector-section">
        <button
          type="button"
          onClick={() => onDemolishRoom(room.id)}
          className="office-action-btn"
          style={{
            justifyContent: 'center',
            background: '#fef2f2',
            borderColor: '#fecaca',
            color: '#b91c1c',
            fontWeight: 700,
          }}
        >
          🔨 {isVi ? 'Phá Dỡ Phòng (Hoàn 70%)' : 'Demolish Room (70% Refund)'}
        </button>
      </div>
    </div>
  );
};
